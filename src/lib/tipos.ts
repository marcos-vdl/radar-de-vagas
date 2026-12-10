// Tipos compartilhados entre as telas, o modo real (Supabase) e o modo demonstração.

export type Modalidade = "remoto" | "hibrido" | "presencial" | "indefinido";
export type Nivel = "estagio" | "junior" | "pleno" | "senior" | "indefinido";

export type Vaga = {
  id: string;
  titulo: string;
  empresa: string;
  local: string;
  modalidade: Modalidade;
  link: string;
  fonte: string; // Greenhouse, Lever, Ashby, Remotive, Texto colado…
  publicada_em: string | null; // ISO
  descricao: string;
};

export type Filtros = {
  modalidades: Modalidade[]; // vazio = todas
  niveis: Nivel[]; // vazio = todos
  local: string;
  dias: number; // 0 = qualquer data
  compat_min: number; // 0 = mostrar todas
  ordem: "compatibilidade" | "data";
};

export const FILTROS_PADRAO: Filtros = { modalidades: [], niveis: [], local: "", dias: 0, compat_min: 0, ordem: "compatibilidade" };

export type Busca = { termos: string[]; filtros: Filtros; ultima_visita: string | null };

export type Problema = { gravidade: "alta" | "media" | "baixa"; titulo: string; detalhe: string };

export type VersaoCorrigida = {
  nome: string;
  titulo: string;
  contato: string[];
  resumo: string;
  experiencias: { cargo: string; empresa: string; periodo: string; itens: string[] }[];
  formacao: { curso: string; instituicao: string; periodo: string }[];
  habilidades: string[];
  idiomas: string[];
  outros: { titulo: string; itens: string[] }[];
};

export type AnaliseIA = {
  resumo: string;
  sugestoes: Problema[];
  palavras_chave: string[];
  versao_corrigida: VersaoCorrigida;
};

export type ChecagemATS = {
  nota: number;
  problemas: Problema[];
  secoes: { nome: string; achou: boolean }[];
  contato: { email: boolean; telefone: boolean; linkedin: boolean };
  palavras: number;
  paginas: number;
};

export type Curriculo = {
  arquivo_nome: string | null;
  texto_extraido: string;
  enviado_em: string | null;
  analise: { ats: ChecagemATS; ia?: AnaliseIA; ia_em?: string } | null;
};

export type Requisito = { requisito: string; tem: boolean; evidencia: string };

export type Comparacao = {
  nota: number;
  resumo: string;
  obrigatorios: Requisito[];
  desejaveis: Requisito[];
  sugestoes: string[];
  palavras_faltando: string[];
};

export type Etapa = "salva" | "enviada" | "entrevista" | "retorno";
export const ETAPAS: { id: Etapa; nome: string }[] = [
  { id: "salva", nome: "Salvas" },
  { id: "enviada", nome: "Enviadas" },
  { id: "entrevista", nome: "Entrevista" },
  { id: "retorno", nome: "Retorno" },
];

export type Candidatura = {
  id: string;
  titulo: string;
  empresa: string;
  local: string;
  link: string | null;
  fonte: string;
  descricao: string | null;
  compatibilidade: number | null;
  analise: Comparacao | null;
  carta: string | null;
  etapa: Etapa;
  concluida: boolean;
  nota: string | null;
  lembrete_em: string | null; // AAAA-MM-DD
  enviada_em: string | null;
  criado_em: string;
};

export type NovaCandidatura = Pick<Candidatura, "titulo" | "empresa" | "local" | "link" | "fonte" | "descricao"> &
  Partial<Pick<Candidatura, "compatibilidade" | "analise" | "etapa">>;

export type ResultadoVagas = { vagas: Vaga[]; avisos: string[] };

export type VagaLida = { titulo: string; empresa: string; local: string; descricao: string; link: string };
