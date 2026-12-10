// Compatibilidade rápida (sem IA) entre currículo e vaga, para a lista de vagas.
// A análise detalhada de uma vaga é feita pela IA, sob demanda.
import type { Nivel, Vaga } from "./tipos";

export function normalizar(t: string): string {
  return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

type Habilidade = { nome: string; re: RegExp };
const h = (nome: string, padrao: string): Habilidade => ({
  nome,
  re: new RegExp(`(^|[^a-z0-9+#.])(${padrao})(?=$|[^a-z0-9+#])`, "i"),
});

export const HABILIDADES: Habilidade[] = [
  h("JavaScript", "javascript|js|es6"),
  h("TypeScript", "typescript|ts"),
  h("React", "react(\\.js|js)?"),
  h("React Native", "react native"),
  h("Next.js", "next(\\.js|js)"),
  h("Vue", "vue(\\.js|js)?"),
  h("Angular", "angular"),
  h("Node.js", "node(\\.js|js)?"),
  h("Express", "express(\\.js|js)?"),
  h("NestJS", "nest(\\.js|js)"),
  h("HTML", "html5?"),
  h("CSS", "css3?|sass|scss"),
  h("Tailwind", "tailwind"),
  h("Python", "python"),
  h("Django", "django"),
  h("Flask", "flask"),
  h("FastAPI", "fastapi"),
  h("Java", "java(?!script)"),
  h("Spring", "spring( boot)?"),
  h("Kotlin", "kotlin"),
  h("C#", "c#|csharp"),
  h(".NET", "\\.net|dotnet|asp\\.net"),
  h("PHP", "php"),
  h("Laravel", "laravel"),
  h("Go", "golang"),
  h("Rust", "rust"),
  h("Ruby", "ruby|rails"),
  h("Swift", "swift"),
  h("Flutter", "flutter|dart"),
  h("SQL", "sql"),
  h("PostgreSQL", "postgres(ql)?"),
  h("MySQL", "mysql|mariadb"),
  h("SQL Server", "sql server|mssql"),
  h("MongoDB", "mongo(db)?"),
  h("Redis", "redis"),
  h("Supabase", "supabase"),
  h("Firebase", "firebase"),
  h("Docker", "docker"),
  h("Kubernetes", "kubernetes|k8s"),
  h("AWS", "aws|amazon web services"),
  h("Azure", "azure"),
  h("Google Cloud", "gcp|google cloud"),
  h("Terraform", "terraform"),
  h("Linux", "linux"),
  h("Git", "git|github|gitlab"),
  h("CI/CD", "ci/cd|ci cd|github actions|pipelines?"),
  h("APIs REST", "rest(ful)?|apis?"),
  h("GraphQL", "graphql"),
  h("Testes automatizados", "jest|vitest|cypress|playwright|testes automatizados|unit tests?|testes unitarios|tdd"),
  h("Kafka", "kafka|rabbitmq|mensageria"),
  h("Microsserviços", "microsservicos|microservices"),
  h("Power BI", "power ?bi"),
  h("Excel", "excel"),
  h("Pandas", "pandas"),
  h("Machine Learning", "machine learning|aprendizado de maquina"),
  h("IA generativa", "llm|ia generativa|generative ai|openai|gemini"),
  h("Figma", "figma"),
  h("UX", "ux|user experience"),
  h("Scrum/Ágil", "scrum|kanban|agil|agile"),
  h("SEO", "seo"),
  h("Salesforce", "salesforce"),
  h("SAP", "sap"),
  h("Inglês", "ingles|english"),
  h("Espanhol", "espanhol|spanish"),
];

export function extrairHabilidades(texto: string): string[] {
  const t = normalizar(texto);
  return HABILIDADES.filter((x) => x.re.test(t)).map((x) => x.nome);
}

export type ResultadoCompat = { nota: number | null; tem: string[]; falta: string[] };

/**
 * Compara as habilidades pedidas na vaga com as do currículo.
 * Sem pelo menos 2 habilidades reconhecidas na vaga, não dá nota (fica "—").
 */
export function compatibilidade(vagaTexto: string, curriculoTexto: string, extras: string[] = []): ResultadoCompat {
  const pedidas = extrairHabilidades(vagaTexto);
  const doCurriculo = new Set([...extrairHabilidades(curriculoTexto), ...extrairHabilidades(extras.join(" , "))]);
  const tem = pedidas.filter((p) => doCurriculo.has(p));
  const falta = pedidas.filter((p) => !doCurriculo.has(p));
  if (pedidas.length < 2) return { nota: null, tem, falta };
  return { nota: Math.round((100 * tem.length) / pedidas.length), tem, falta };
}

export function detectarNivel(titulo: string): Nivel {
  const t = normalizar(titulo);
  if (/\b(estagio|estagiari[oa]|intern(ship)?)\b/.test(t)) return "estagio";
  if (/\b(junior|jr\.?|entry[- ]level|associate)\b/.test(t)) return "junior";
  if (/\b(senior|sr\.?|staff|principal|lead|especialista)\b/.test(t)) return "senior";
  if (/\b(pleno|pl\.?|mid[- ]level|intermediate)\b/.test(t)) return "pleno";
  return "indefinido";
}

export const NOMES_NIVEL: Record<Nivel, string> = {
  estagio: "Estágio",
  junior: "Júnior",
  pleno: "Pleno",
  senior: "Sênior",
  indefinido: "Não informado",
};

export const NOMES_MODALIDADE = {
  remoto: "Remoto",
  hibrido: "Híbrido",
  presencial: "Presencial",
  indefinido: "Não informado",
} as const;

export const textoDaVaga = (v: Pick<Vaga, "titulo" | "descricao">) => `${v.titulo}\n${v.descricao}`;
