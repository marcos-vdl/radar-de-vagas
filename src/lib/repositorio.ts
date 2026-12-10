// Camada de dados: as telas só falam com esta interface.
// Existem duas implementações: a real (Supabase) e a de demonstração (dados fictícios na memória).
import type { SupabaseClient } from "@supabase/supabase-js";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { traduzirErro } from "./erros";
import {
  FILTROS_PADRAO, type AnaliseIA, type Busca, type Candidatura, type ChecagemATS, type Comparacao,
  type Curriculo, type NovaCandidatura, type ResultadoVagas, type Vaga, type VagaLida,
} from "./tipos";

export type VagaParaIA = Pick<Vaga, "titulo" | "empresa" | "local" | "descricao">;

export interface Repositorio {
  demo: boolean;
  email: string;
  nome(): Promise<string>;
  salvarNome(nome: string): Promise<void>;
  busca(): Promise<Busca>;
  salvarBusca(b: Partial<Busca>): Promise<void>;
  curriculo(): Promise<Curriculo | null>;
  enviarCurriculo(arquivo: File, texto: string, ats: ChecagemATS): Promise<Curriculo>;
  salvarAnaliseIA(ia: AnaliseIA): Promise<void>;
  linkPdfOriginal(): Promise<string | null>;
  analisarCurriculo(texto: string): Promise<AnaliseIA>;
  compararVaga(curriculo: string, vaga: VagaParaIA): Promise<Comparacao>;
  carta(curriculo: string, vaga: VagaParaIA): Promise<string>;
  buscarVagas(termos: string[]): Promise<ResultadoVagas>;
  lerLink(url: string): Promise<VagaLida & { modalidade?: Vaga["modalidade"] }>;
  candidaturas(): Promise<Candidatura[]>;
  criarCandidatura(n: NovaCandidatura): Promise<Candidatura>;
  atualizarCandidatura(id: string, campos: Partial<Candidatura>): Promise<void>;
  excluirCandidatura(id: string): Promise<void>;
  exportar(): Promise<Record<string, unknown>>;
  excluirConta(): Promise<void>;
  sair(): Promise<void>;
}

export class ErroAmigavel extends Error {}

function falhou(error: { message: string } | null): asserts error is null {
  if (error) throw new ErroAmigavel(traduzirErro(error.message));
}

const COLUNAS_CANDIDATURA =
  "id, titulo, empresa, local, link, fonte, descricao, compatibilidade, analise, carta, etapa, concluida, nota, lembrete_em, enviada_em, criado_em";

export function criarRepositorioReal(sb: SupabaseClient, usuarioId: string, email: string): Repositorio {
  async function funcao<T>(nome: string, corpo: Record<string, unknown>): Promise<T> {
    const { data, error } = await sb.functions.invoke(nome, { body: corpo });
    if (error) {
      if (error instanceof FunctionsHttpError) {
        const detalhe = await error.context.json().catch(() => null);
        throw new ErroAmigavel(detalhe?.erro ?? "O servidor não respondeu. Tente de novo.");
      }
      throw new ErroAmigavel("Sem conexão com o servidor. Confira a internet e tente de novo.");
    }
    return data as T;
  }

  const ia = async <T,>(acao: string, extra: Record<string, unknown>) =>
    (await funcao<{ resultado: T }>("ia", { acao, ...extra })).resultado;

  return {
    demo: false,
    email,
    async nome() {
      const { data } = await sb.from("perfis").select("nome").eq("id", usuarioId).single();
      return data?.nome ?? "";
    },
    async salvarNome(nome) {
      const { error } = await sb.from("perfis").update({ nome: nome.trim().slice(0, 120) }).eq("id", usuarioId);
      falhou(error);
    },
    async busca() {
      const { data } = await sb.from("buscas").select("termos, filtros, ultima_visita").eq("usuario_id", usuarioId).maybeSingle();
      return {
        termos: data?.termos ?? [],
        filtros: { ...FILTROS_PADRAO, ...(data?.filtros ?? {}) },
        ultima_visita: data?.ultima_visita ?? null,
      };
    },
    async salvarBusca(b) {
      const { error } = await sb.from("buscas").upsert({ usuario_id: usuarioId, ...b }, { onConflict: "usuario_id" });
      falhou(error);
    },
    async curriculo() {
      const { data } = await sb.from("curriculos").select("arquivo_nome, texto_extraido, enviado_em, analise").eq("usuario_id", usuarioId).maybeSingle();
      return data ? { ...data, texto_extraido: data.texto_extraido ?? "" } : null;
    },
    async enviarCurriculo(arquivo, texto, ats) {
      const caminho = `${usuarioId}/curriculo.pdf`;
      const up = await sb.storage.from("curriculos").upload(caminho, arquivo, { upsert: true, contentType: "application/pdf" });
      falhou(up.error);
      const registro = {
        usuario_id: usuarioId,
        arquivo_caminho: caminho,
        arquivo_nome: arquivo.name.slice(0, 200),
        texto_extraido: texto,
        analise: { ats },
        enviado_em: new Date().toISOString(),
      };
      const { error } = await sb.from("curriculos").upsert(registro, { onConflict: "usuario_id" });
      falhou(error);
      return { arquivo_nome: registro.arquivo_nome, texto_extraido: texto, enviado_em: registro.enviado_em, analise: { ats } };
    },
    async salvarAnaliseIA(analiseIA) {
      const atual = await this.curriculo();
      if (!atual?.analise) return;
      const { error } = await sb.from("curriculos")
        .update({ analise: { ...atual.analise, ia: analiseIA, ia_em: new Date().toISOString() } })
        .eq("usuario_id", usuarioId);
      falhou(error);
    },
    async linkPdfOriginal() {
      const { data } = await sb.storage.from("curriculos").createSignedUrl(`${usuarioId}/curriculo.pdf`, 120);
      return data?.signedUrl ?? null;
    },
    analisarCurriculo: (texto) => ia<AnaliseIA>("analisar-curriculo", { curriculo: texto }),
    compararVaga: (curriculo, vaga) => ia<Comparacao>("comparar-vaga", { curriculo, vaga }),
    carta: async (curriculo, vaga) => (await ia<{ carta: string }>("carta", { curriculo, vaga })).carta,
    buscarVagas: (termos) => funcao<ResultadoVagas>("vagas", { acao: "buscar", termos }),
    lerLink: async (url) => (await funcao<{ vaga: VagaLida }>("vagas", { acao: "ler-link", url })).vaga,
    async candidaturas() {
      const { data, error } = await sb.from("candidaturas").select(COLUNAS_CANDIDATURA).order("criado_em", { ascending: false });
      falhou(error);
      return (data ?? []) as Candidatura[];
    },
    async criarCandidatura(n) {
      const { data, error } = await sb.from("candidaturas").insert({ ...n, usuario_id: usuarioId }).select(COLUNAS_CANDIDATURA).single();
      falhou(error);
      return data as Candidatura;
    },
    async atualizarCandidatura(id, campos) {
      const { id: _id, criado_em: _c, ...resto } = campos;
      const { error } = await sb.from("candidaturas").update(resto).eq("id", id);
      falhou(error);
    },
    async excluirCandidatura(id) {
      const { error } = await sb.from("candidaturas").delete().eq("id", id);
      falhou(error);
    },
    async exportar() {
      const [perfil, buscas, curriculo, candidaturas] = await Promise.all([
        sb.from("perfis").select("*").eq("id", usuarioId).maybeSingle(),
        sb.from("buscas").select("*").eq("usuario_id", usuarioId).maybeSingle(),
        sb.from("curriculos").select("*").eq("usuario_id", usuarioId).maybeSingle(),
        sb.from("candidaturas").select("*").eq("usuario_id", usuarioId),
      ]);
      return {
        exportado_em: new Date().toISOString(),
        conta: { id: usuarioId, email },
        perfil: perfil.data,
        buscas: buscas.data,
        curriculo: curriculo.data,
        candidaturas: candidaturas.data ?? [],
        observacao: "O PDF original do currículo pode ser baixado em Meu currículo.",
      };
    },
    async excluirConta() {
      await funcao<{ ok: boolean }>("excluir-conta", {});
      await sb.auth.signOut({ scope: "local" });
    },
    async sair() {
      await sb.auth.signOut();
    },
  };
}
