// Validação das respostas da IA. Se algo vier fora do formato, lança erro
// (a função responde erro em vez de mostrar coisa inventada ou quebrada).

type Obj = Record<string, unknown>;

export class RespostaInvalida extends Error {}

const ehObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

function texto(v: unknown, max: number, obrigatorio = false): string {
  if (v === undefined || v === null) {
    if (obrigatorio) throw new RespostaInvalida("campo de texto ausente");
    return "";
  }
  if (typeof v !== "string") throw new RespostaInvalida("esperava texto");
  const t = v.replace(/\u0000/g, "").trim();
  if (obrigatorio && !t) throw new RespostaInvalida("texto vazio");
  return t.slice(0, max);
}

function lista<T>(v: unknown, max: number, item: (x: unknown) => T): T[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) throw new RespostaInvalida("esperava lista");
  return v.slice(0, max).map(item);
}

const textos = (v: unknown, max: number, tam = 300) =>
  lista(v, max, (x) => texto(x, tam)).filter(Boolean);

function nota(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) throw new RespostaInvalida("nota inválida");
  return Math.max(0, Math.min(100, Math.round(n)));
}

function gravidade(v: unknown): "alta" | "media" | "baixa" {
  const g = String(v ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return g === "alta" || g === "baixa" ? g : "media";
}

export function validarAnalise(v: unknown) {
  if (!ehObj(v)) throw new RespostaInvalida("análise não é objeto");
  const vc = v.versao_corrigida;
  if (!ehObj(vc)) throw new RespostaInvalida("sem versão corrigida");
  return {
    resumo: texto(v.resumo, 800, true),
    sugestoes: lista(v.sugestoes, 12, (s) => {
      if (!ehObj(s)) throw new RespostaInvalida("sugestão inválida");
      return { gravidade: gravidade(s.gravidade), titulo: texto(s.titulo, 140, true), detalhe: texto(s.detalhe, 600) };
    }),
    palavras_chave: textos(v.palavras_chave, 40, 60),
    versao_corrigida: {
      nome: texto(vc.nome, 120),
      titulo: texto(vc.titulo, 140),
      contato: textos(vc.contato, 6, 160),
      resumo: texto(vc.resumo, 1200),
      experiencias: lista(vc.experiencias, 12, (e) => {
        if (!ehObj(e)) throw new RespostaInvalida("experiência inválida");
        return {
          cargo: texto(e.cargo, 140),
          empresa: texto(e.empresa, 140),
          periodo: texto(e.periodo, 60),
          itens: textos(e.itens, 10, 400),
        };
      }),
      formacao: lista(vc.formacao, 8, (f) => {
        if (!ehObj(f)) throw new RespostaInvalida("formação inválida");
        return { curso: texto(f.curso, 160), instituicao: texto(f.instituicao, 160), periodo: texto(f.periodo, 60) };
      }),
      habilidades: textos(vc.habilidades, 40, 60),
      idiomas: textos(vc.idiomas, 8, 80),
      outros: lista(vc.outros, 6, (o) => {
        if (!ehObj(o)) throw new RespostaInvalida("seção inválida");
        return { titulo: texto(o.titulo, 80), itens: textos(o.itens, 12, 300) };
      }).filter((o) => o.titulo && o.itens.length),
    },
  };
}

function requisitos(v: unknown) {
  return lista(v, 20, (r) => {
    if (!ehObj(r)) throw new RespostaInvalida("requisito inválido");
    return { requisito: texto(r.requisito, 200, true), tem: r.tem === true, evidencia: texto(r.evidencia, 300) };
  });
}

export function validarComparacao(v: unknown) {
  if (!ehObj(v)) throw new RespostaInvalida("comparação não é objeto");
  return {
    nota: nota(v.nota),
    resumo: texto(v.resumo, 600, true),
    obrigatorios: requisitos(v.obrigatorios),
    desejaveis: requisitos(v.desejaveis),
    sugestoes: textos(v.sugestoes, 8, 400),
    palavras_faltando: textos(v.palavras_faltando, 20, 60),
  };
}

export function validarCarta(v: unknown) {
  if (!ehObj(v)) throw new RespostaInvalida("carta não é objeto");
  return { carta: texto(v.carta, 4000, true) };
}
