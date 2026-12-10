// Testes de ponta a ponta das Edge Functions com a rede simulada:
// Supabase (auth, banco, storage), Gemini e as fontes de vagas respondem com dados de exemplo.
// Rode com: deno test --allow-env --no-check supabase/functions/_compartilhado/
import { deepStrictEqual as igual, ok } from "node:assert/strict";

type Handler = (req: Request) => Promise<Response>;
const URL_SB = "https://teste.supabase.co";
Deno.env.set("SUPABASE_URL", URL_SB);
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "chave-servico-de-teste");
Deno.env.set("GEMINI_API_KEY", "chave-gemini-de-teste");

let cota = 0;
let limiteAtingido = false;
let respostaGemini: unknown = {};
const chamadas: string[] = [];

const resp = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

globalThis.fetch = async (entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const req = new Request(entrada, init);
  const u = new URL(req.url);
  chamadas.push(`${req.method} ${u.host}${u.pathname}`);
  if (u.origin === URL_SB) {
    if (u.pathname === "/auth/v1/user") {
      return req.headers.get("authorization") === "Bearer token-bom"
        ? resp({ id: "11111111-1111-1111-1111-111111111111", email: "a@x.com", aud: "authenticated", role: "authenticated" })
        : resp({ msg: "invalid JWT" }, 401);
    }
    if (u.pathname === "/rest/v1/rpc/consumir_cota_ia") return resp(limiteAtingido ? -1 : ++cota);
    if (u.pathname === "/rest/v1/fontes") return resp([{ tipo: "greenhouse", slug: "exemplo", nome: "Exemplo SA" }]);
    if (u.pathname === "/rest/v1/vagas_cache") return req.method === "GET" ? resp([]) : resp(null, 201);
    if (u.pathname === "/storage/v1/object/list/curriculos") return resp([{ name: "curriculo.pdf" }]);
    if (u.pathname === "/storage/v1/object/curriculos") return resp([{ name: "curriculo.pdf" }]);
    if (u.pathname.startsWith("/auth/v1/admin/users/")) return resp({});
    return resp({ erro: `rota não simulada ${u.pathname}` }, 404);
  }
  if (u.host === "generativelanguage.googleapis.com") {
    ok(req.headers.get("x-goog-api-key"), "a chave vai no cabeçalho, não na URL");
    return resp({ candidates: [{ content: { parts: [{ text: JSON.stringify(respostaGemini) }] } }] });
  }
  if (u.host === "boards-api.greenhouse.io") {
    return resp({ jobs: [
      { id: 1, title: "Desenvolvedor React Pleno", absolute_url: "https://boards.greenhouse.io/exemplo/jobs/1", location: { name: "Remoto" }, content: "&lt;p&gt;React e TypeScript&lt;/p&gt;", first_published: "2026-12-09T10:00:00Z" },
      { id: 2, title: "Analista Financeiro", absolute_url: "https://boards.greenhouse.io/exemplo/jobs/2", location: { name: "SP" }, content: "" },
    ] });
  }
  if (u.host === "remotive.com") {
    return resp({ jobs: [{ id: 7, title: "React Developer", company_name: "Remota", url: "https://remotive.com/x/7", description: "<p>React</p>", publication_date: "2026-12-08T10:00:00" }] });
  }
  return resp({ erro: "host inesperado" }, 500);
};

async function carregar(caminho: string): Promise<Handler> {
  let capturado: Handler | undefined;
  const original = Deno.serve;
  // @ts-ignore: troca temporária só para capturar o handler
  Deno.serve = (h: Handler) => { capturado = h; return {} as Deno.HttpServer; };
  await import(caminho);
  Deno.serve = original;
  return capturado!;
}

const post = (corpo: unknown, token = "token-bom") =>
  new Request("https://funcao.local", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Origin: "https://marcos-vdl.github.io" },
    body: JSON.stringify(corpo),
  });

const ia = await carregar("../ia/index.ts");
const vagas = await carregar("../vagas/index.ts");
const excluir = await carregar("../excluir-conta/index.ts");
const CV = "Fulano Exemplo. Desenvolvedor React com 2 anos de experiência em TypeScript, testes e APIs REST. ".repeat(4);
const VAGA = { titulo: "Dev React", empresa: "X", local: "Remoto", descricao: "Requisitos: React, TypeScript, Docker e AWS. ".repeat(4) };

Deno.test("ia: sem login responde 401", async () => {
  const r = await ia(post({ acao: "carta", curriculo: CV, vaga: VAGA }, "token-ruim"));
  igual(r.status, 401);
});

Deno.test("ia: CORS só libera o site", async () => {
  const r = await ia(new Request("https://f.local", { method: "OPTIONS", headers: { Origin: "https://site-malicioso.com" } }));
  igual(r.headers.get("Access-Control-Allow-Origin"), "https://marcos-vdl.github.io");
});

Deno.test("ia: comparação válida passa e é limpa", async () => {
  respostaGemini = { nota: 72, resumo: "Bom", obrigatorios: [{ requisito: "React", tem: true, evidencia: "2 anos" }], desejaveis: [], sugestoes: [], palavras_faltando: ["Docker"] };
  const r = await ia(post({ acao: "comparar-vaga", curriculo: CV, vaga: VAGA }));
  igual(r.status, 200);
  const d = await r.json();
  igual(d.resultado.nota, 72);
  igual(d.resultado.palavras_faltando, ["Docker"]);
});

Deno.test("ia: resposta fora do formato vira erro, não lixo na tela", async () => {
  respostaGemini = { qualquer: "coisa" };
  const r = await ia(post({ acao: "comparar-vaga", curriculo: CV, vaga: VAGA }));
  igual(r.status, 502);
});

Deno.test("ia: cota estourada responde 429 sem chamar o Gemini", async () => {
  limiteAtingido = true;
  const antes = chamadas.filter((c) => c.includes("generativelanguage")).length;
  const r = await ia(post({ acao: "carta", curriculo: CV, vaga: VAGA }));
  limiteAtingido = false;
  igual(r.status, 429);
  igual(chamadas.filter((c) => c.includes("generativelanguage")).length, antes);
});

Deno.test("ia: texto curto e ação desconhecida são recusados", async () => {
  igual((await ia(post({ acao: "carta", curriculo: "curto", vaga: VAGA }))).status, 400);
  igual((await ia(post({ acao: "apagar-tudo", curriculo: CV }))).status, 400);
});

Deno.test("vagas: busca junta Greenhouse e Remotive e filtra pelo termo", async () => {
  const r = await vagas(post({ acao: "buscar", termos: ["Desenvolvedor React", "", "x".repeat(500)] }));
  igual(r.status, 200);
  const d = await r.json();
  const titulos = d.vagas.map((v: { titulo: string }) => v.titulo).sort();
  igual(titulos, ["Desenvolvedor React Pleno", "React Developer"]);
  ok(!titulos.includes("Analista Financeiro"), "não traz vaga fora da área");
});

Deno.test("vagas: link do LinkedIn é recusado com orientação", async () => {
  const r = await vagas(post({ acao: "ler-link", url: "https://www.linkedin.com/jobs/view/1" }));
  igual(r.status, 422);
  ok((await r.json()).erro.includes("Colar texto"));
});

Deno.test("vagas: link para endereço interno é recusado", async () => {
  const r = await vagas(post({ acao: "ler-link", url: "https://127.0.0.1/admin" }));
  igual(r.status, 422);
});

Deno.test("excluir-conta: apaga o PDF e depois o usuário", async () => {
  chamadas.length = 0;
  const r = await excluir(post({}));
  igual(r.status, 200);
  const ordem = chamadas.filter((c) => c.includes("teste.supabase.co") && !c.endsWith("/auth/v1/user"));
  ok(ordem.findIndex((c) => c.includes("/storage/")) < ordem.findIndex((c) => c.includes("/admin/users/")), "PDF antes do usuário");
  ok(ordem.some((c) => c.startsWith("DELETE") && c.includes("/admin/users/11111111")));
});
