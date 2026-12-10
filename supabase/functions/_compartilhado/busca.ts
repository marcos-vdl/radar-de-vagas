// Lógica pura da busca de vagas (sem rede), testada com `deno test`.

export type Modalidade = "remoto" | "hibrido" | "presencial" | "indefinido";

export type Vaga = {
  id: string;
  titulo: string;
  empresa: string;
  local: string;
  modalidade: Modalidade;
  link: string;
  fonte: string;
  publicada_em: string | null;
  descricao: string;
};

export const MAX_DESCRICAO = 6000;

export function normalizar(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const ENTIDADES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#34": '"',
};

export function decodificarEntidades(t: string): string {
  return t.replace(/&(#x?[0-9a-f]+|[a-z]+[0-9]*);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k in ENTIDADES) return ENTIDADES[k];
    if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16) || 32);
    if (k.startsWith("#")) return String.fromCodePoint(parseInt(k.slice(1), 10) || 32);
    return m;
  });
}

/** HTML -> texto simples, mantendo quebras de parágrafo e itens. */
export function htmlParaTexto(html: string): string {
  let t = html;
  if (/&lt;\w/.test(t)) t = decodificarEntidades(t); // Greenhouse manda o HTML "escapado"
  t = t
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<\/(p|div|h[1-6]|ul|ol|li|section|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  t = decodificarEntidades(t);
  return t
    .split("\n")
    .map((l) => l.replace(/[ \t ]+/g, " ").trim())
    .filter((l, i, arr) => l || (i > 0 && arr[i - 1]))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function detectarModalidade(...partes: (string | null | undefined)[]): Modalidade {
  const t = normalizar(partes.filter(Boolean).join(" "));
  if (/\b(hibrido|hybrid)\b/.test(t)) return "hibrido";
  if (/\b(remoto|remote|home ?office|anywhere|teletrabalho)\b/.test(t)) return "remoto";
  if (/\b(presencial|on-?site|in office|in-office)\b/.test(t)) return "presencial";
  return "indefinido";
}

// ---------------------------------------------------------------
// Casar termos de busca com vagas
// ---------------------------------------------------------------
const PARADAS = new Set(["de", "da", "do", "das", "dos", "em", "para", "e", "a", "o", "as", "os", "com", "vaga", "vagas", "of", "the", "and", "in", "for"]);

const CARGO_GENERICO = ["desenvolvedor", "desenvolvedora", "developer", "dev", "engineer", "engenheiro", "engenheira", "programador", "programadora", "software"];

const SINONIMOS: Record<string, string[]> = {
  desenvolvedor: CARGO_GENERICO,
  desenvolvedora: CARGO_GENERICO,
  developer: CARGO_GENERICO,
  dev: CARGO_GENERICO,
  programador: CARGO_GENERICO,
  engenheiro: ["engenheiro", "engenheira", "engineer"],
  engineer: ["engenheiro", "engenheira", "engineer"],
  analista: ["analista", "analyst"],
  analyst: ["analista", "analyst"],
  frontend: ["frontend", "front-end", "front end"],
  "front-end": ["frontend", "front-end", "front end"],
  backend: ["backend", "back-end", "back end"],
  "back-end": ["backend", "back-end", "back end"],
  fullstack: ["fullstack", "full-stack", "full stack"],
  "full-stack": ["fullstack", "full-stack", "full stack"],
  dados: ["dados", "data"],
  data: ["dados", "data"],
  "node.js": ["node"],
  nodejs: ["node"],
  node: ["node"],
  qa: ["qa", "quality", "teste", "testes", "test"],
  suporte: ["suporte", "support"],
  support: ["suporte", "support"],
  designer: ["designer", "design"],
  produto: ["produto", "product"],
  product: ["produto", "product"],
  vendas: ["vendas", "sales"],
  sales: ["vendas", "sales"],
  financeiro: ["financeiro", "finance", "financial", "accounting"],
  contabil: ["contabil", "accounting", "accountant"],
  marketing: ["marketing"],
  rh: ["rh", "recursos humanos", "people", "hr", "recruiter", "talent"],
  infraestrutura: ["infraestrutura", "infrastructure", "infra", "devops", "sre"],
  devops: ["devops", "sre", "platform", "infrastructure"],
  seguranca: ["seguranca", "security"],
  mobile: ["mobile", "android", "ios"],
};

const NIVEIS: Record<string, RegExp> = {
  estagio: /\b(estagio|estagiari[oa]|intern|internship)\b/,
  junior: /\b(junior|jr\.?|entry[- ]level|associate)\b/,
  pleno: /\b(pleno|pl\.?|mid[- ]level|intermediate)\b/,
  senior: /\b(senior|sr\.?|staff|principal|lead|especialista)\b/,
};
const PALAVRA_NIVEL: Record<string, keyof typeof NIVEIS> = {
  estagio: "estagio", estagiario: "estagio", estagiaria: "estagio", intern: "estagio",
  junior: "junior", jr: "junior",
  pleno: "pleno", pl: "pleno",
  senior: "senior", sr: "senior",
};
const PALAVRA_MODALIDADE: Record<string, Modalidade> = {
  remoto: "remoto", remota: "remoto", remote: "remoto", "home-office": "remoto",
  hibrido: "hibrido", hibrida: "hibrido", hybrid: "hibrido",
  presencial: "presencial", onsite: "presencial",
};

/** Tokens que importam no termo (sem palavras vazias). */
export function tokensDoTermo(termo: string): string[] {
  return normalizar(termo)
    .replace(/[^a-z0-9.#+\- ]/g, " ")
    .split(" ")
    .map((t) => t.replace(/^[.\-]+|[.\-]+$/g, ""))
    .filter((t) => t && !PARADAS.has(t));
}

function contemPalavra(texto: string, palavra: string): boolean {
  const p = palavra.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${p}([^a-z0-9]|$)`).test(texto);
}

/** A vaga atende ao termo? Todas as palavras do termo precisam aparecer (com sinônimos). */
export function vagaCasaTermo(vaga: Pick<Vaga, "titulo" | "descricao" | "modalidade" | "local">, termo: string): boolean {
  const tokens = tokensDoTermo(termo);
  if (!tokens.length) return false;
  const titulo = normalizar(vaga.titulo);
  const inicioDescricao = normalizar(vaga.descricao.slice(0, 2500));
  let significativos = 0;
  for (const tk of tokens) {
    if (tk in PALAVRA_NIVEL) {
      if (!NIVEIS[PALAVRA_NIVEL[tk]].test(titulo)) return false;
      continue;
    }
    if (tk in PALAVRA_MODALIDADE) {
      if (vaga.modalidade !== PALAVRA_MODALIDADE[tk]) return false;
      continue;
    }
    significativos++;
    const alternativas = SINONIMOS[tk] ?? [tk];
    const generico = CARGO_GENERICO.includes(tk);
    const noTitulo = alternativas.some((a) => contemPalavra(titulo, a));
    // Tecnologias (react, python…) podem aparecer só na descrição; cargos precisam estar no título
    const naDescricao = !generico && !(tk in SINONIMOS) && contemPalavra(inicioDescricao, tk);
    if (!noTitulo && !naDescricao) return false;
  }
  // Termo só com nível/modalidade (ex.: "Remoto") não traz vaga nenhuma sozinho: evita lista gigante
  return significativos > 0;
}

/** Junta vagas repetidas (mesmo título e empresa). */
export function semRepetidas(vagas: Vaga[]): Vaga[] {
  const vistos = new Set<string>();
  return vagas.filter((v) => {
    const k = `${normalizar(v.titulo)}|${normalizar(v.empresa)}`;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

// ---------------------------------------------------------------
// Normalização das fontes
// ---------------------------------------------------------------
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const iso = (v: unknown): string | null => {
  if (v === null || v === undefined || v === "") return null;
  const d = new Date(typeof v === "number" ? v : String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
const corta = (t: string) => (t.length > MAX_DESCRICAO ? t.slice(0, MAX_DESCRICAO) + "…" : t);
const httpOk = (u: unknown) => (typeof u === "string" && /^https:\/\//i.test(u) ? u : "");

export function deGreenhouse(dados: Obj, nomeEmpresa: string): Vaga[] {
  return ((dados?.jobs ?? []) as Obj[]).map((j) => {
    const descricao = corta(htmlParaTexto(String(j.content ?? "")));
    const local = String(j.location?.name ?? "");
    return {
      id: `gh-${j.id}`,
      titulo: String(j.title ?? "").trim(),
      empresa: String(j.company_name ?? nomeEmpresa),
      local,
      modalidade: detectarModalidade(local, j.title),
      link: httpOk(j.absolute_url),
      fonte: "Greenhouse",
      publicada_em: iso(j.first_published ?? j.updated_at),
      descricao,
    };
  }).filter((v) => v.titulo && v.link);
}

export function deLever(dados: Obj[], nomeEmpresa: string): Vaga[] {
  return (Array.isArray(dados) ? dados : []).map((j) => {
    const listas = ((j.lists ?? []) as Obj[])
      .map((l) => `${l.text ?? ""}\n${htmlParaTexto(String(l.content ?? ""))}`)
      .join("\n\n");
    const descricao = corta([j.descriptionPlain ?? "", listas, j.additionalPlain ?? ""].join("\n\n").trim());
    const local = String(j.categories?.location ?? "");
    const tipo = String(j.workplaceType ?? "");
    return {
      id: `lv-${j.id}`,
      titulo: String(j.text ?? "").trim(),
      empresa: nomeEmpresa,
      local,
      modalidade: tipo === "remote" ? "remoto" : tipo === "hybrid" ? "hibrido" : tipo === "onsite" ? "presencial" : detectarModalidade(local),
      link: httpOk(j.hostedUrl),
      fonte: "Lever",
      publicada_em: iso(j.createdAt),
      descricao,
    } as Vaga;
  }).filter((v) => v.titulo && v.link);
}

export function deAshby(dados: Obj, nomeEmpresa: string): Vaga[] {
  return ((dados?.jobs ?? []) as Obj[])
    .filter((j) => j.isListed !== false)
    .map((j) => {
      const local = String(j.location ?? "");
      const tipo = normalizar(String(j.workplaceType ?? ""));
      return {
        id: `ab-${j.id}`,
        titulo: String(j.title ?? "").trim(),
        empresa: nomeEmpresa,
        local,
        modalidade: j.isRemote || tipo === "remote" ? "remoto" : tipo === "hybrid" ? "hibrido" : tipo === "onsite" ? "presencial" : detectarModalidade(local),
        link: httpOk(j.jobUrl),
        fonte: "Ashby",
        publicada_em: iso(j.publishedAt),
        descricao: corta(String(j.descriptionPlain ?? "") || htmlParaTexto(String(j.descriptionHtml ?? ""))),
      } as Vaga;
    })
    .filter((v) => v.titulo && v.link);
}

export function deRemotive(dados: Obj): Vaga[] {
  return ((dados?.jobs ?? []) as Obj[]).map((j) => ({
    id: `rm-${j.id}`,
    titulo: String(j.title ?? "").trim(),
    empresa: String(j.company_name ?? ""),
    local: String(j.candidate_required_location ?? "Remoto"),
    modalidade: "remoto" as Modalidade,
    link: httpOk(j.url),
    fonte: "Remotive",
    publicada_em: iso(j.publication_date),
    descricao: corta(htmlParaTexto(String(j.description ?? ""))),
  })).filter((v) => v.titulo && v.link);
}

// ---------------------------------------------------------------
// Leitura de uma vaga a partir do link
// ---------------------------------------------------------------
const BLOQUEADOS = ["linkedin.com", "indeed.com", "gupy.io", "glassdoor.com", "catho.com.br", "infojobs.com.br", "vagas.com.br"];

export type DestinoLink =
  | { tipo: "bloqueado"; site: string }
  | { tipo: "invalido" }
  | { tipo: "greenhouse"; slug: string; id: string }
  | { tipo: "lever"; slug: string; id: string }
  | { tipo: "ashby"; slug: string; id: string }
  | { tipo: "pagina"; url: string };

export function classificarLink(endereco: string): DestinoLink {
  let u: URL;
  try {
    u = new URL(endereco.trim());
  } catch {
    return { tipo: "invalido" };
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return { tipo: "invalido" };
  const host = u.hostname.toLowerCase();
  // Sem IP direto nem nomes internos
  if (/^[\d.]+$/.test(host) || host.includes(":") || host === "localhost" || !host.includes(".") ||
      /\.(local|internal|localhost)$/.test(host)) return { tipo: "invalido" };
  const bloqueado = BLOQUEADOS.find((b) => host === b || host.endsWith("." + b));
  if (bloqueado) return { tipo: "bloqueado", site: bloqueado };
  const partes = u.pathname.split("/").filter(Boolean);
  if (/(^|\.)greenhouse\.io$/.test(host)) {
    const i = partes.indexOf("jobs");
    const id = i > 0 ? partes[i + 1] : u.searchParams.get("gh_jid") ?? "";
    if (partes[0] && /^\d+$/.test(id ?? "")) return { tipo: "greenhouse", slug: partes[0], id: id! };
  }
  if (host === "jobs.lever.co" && partes.length >= 2) return { tipo: "lever", slug: partes[0], id: partes[1] };
  if (host === "jobs.ashbyhq.com" && partes.length >= 2) return { tipo: "ashby", slug: partes[0], id: partes[1] };
  return { tipo: "pagina", url: u.toString() };
}

/** Procura um JobPosting (schema.org) no HTML; muitas páginas de carreira têm. */
export function lerJsonLd(html: string): { titulo: string; empresa: string; local: string; descricao: string } | null {
  const blocos = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) ?? [];
  for (const b of blocos) {
    const conteudo = b.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    let dados: unknown;
    try {
      dados = JSON.parse(conteudo);
    } catch {
      continue;
    }
    const lista: Obj[] = Array.isArray(dados) ? dados : (dados as Obj)?.["@graph"] ?? [dados];
    const vaga = lista.find((x) => x && (x["@type"] === "JobPosting" || (Array.isArray(x["@type"]) && x["@type"].includes("JobPosting"))));
    if (!vaga) continue;
    const loc = Array.isArray(vaga.jobLocation) ? vaga.jobLocation[0] : vaga.jobLocation;
    const end = loc?.address ?? {};
    return {
      titulo: String(vaga.title ?? ""),
      empresa: String(vaga.hiringOrganization?.name ?? ""),
      local: [end.addressLocality, end.addressRegion, end.addressCountry?.name ?? end.addressCountry].filter((x) => typeof x === "string").join(", ") ||
        (vaga.jobLocationType === "TELECOMMUTE" ? "Remoto" : ""),
      descricao: htmlParaTexto(String(vaga.description ?? "")),
    };
  }
  return null;
}

export function tituloDaPagina(html: string): string {
  const og = html.match(/<meta[^>]+property=["']og:title["'][^>]*content=["']([^"']+)["']/i)?.[1];
  const t = og ?? html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? "";
  return decodificarEntidades(t).trim().slice(0, 200);
}
