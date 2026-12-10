// Edge Function "vagas": busca nas APIs públicas oficiais (Greenhouse, Lever, Ashby, Remotive)
// e lê uma vaga a partir de um link. Nada de robô em LinkedIn, Indeed ou Gupy.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { clienteAdmin, cors, erro, json, lerCorpo, usuarioLogado } from "../_compartilhado/http.ts";
import {
  classificarLink, deAshby, deGreenhouse, deLever, deRemotive, detectarModalidade, htmlParaTexto,
  lerJsonLd, MAX_DESCRICAO, normalizar, semRepetidas, tituloDaPagina, tokensDoTermo, type Vaga, vagaCasaTermo,
} from "../_compartilhado/busca.ts";

const DOZE_HORAS = 12 * 60 * 60 * 1000;
const MAX_POR_FONTE = 400;
const MAX_RESULTADO = 150;
const AGENTE = "RadarDeVagas/1.0 (+https://marcos-vdl.github.io/radar-de-vagas/)";

type Fonte = { tipo: "greenhouse" | "lever" | "ashby"; slug: string; nome: string };

async function baixarJson(url: string): Promise<unknown> {
  const r = await fetch(url, { headers: { "User-Agent": AGENTE, Accept: "application/json" }, signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

/** Lê do cache (12 h) ou busca de novo e guarda. */
async function comCache(admin: SupabaseClient, chave: string, buscar: () => Promise<Vaga[]>): Promise<Vaga[]> {
  const { data } = await admin.from("vagas_cache").select("dados, atualizado_em").eq("chave", chave).maybeSingle();
  if (data && Date.now() - new Date(data.atualizado_em).getTime() < DOZE_HORAS) return data.dados as Vaga[];
  try {
    const vagas = (await buscar()).slice(0, MAX_POR_FONTE);
    await admin.from("vagas_cache").upsert({ chave, dados: vagas, atualizado_em: new Date().toISOString() });
    return vagas;
  } catch (e) {
    if (data) return data.dados as Vaga[]; // fonte fora do ar: usa o que tinha
    throw e;
  }
}

function buscarFonte(f: Fonte): Promise<Vaga[]> {
  const slug = encodeURIComponent(f.slug);
  if (f.tipo === "greenhouse") {
    return baixarJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`).then((d) => deGreenhouse(d as never, f.nome));
  }
  if (f.tipo === "lever") {
    return baixarJson(`https://api.lever.co/v0/postings/${slug}?mode=json`).then((d) => deLever(d as never, f.nome));
  }
  return baixarJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}`).then((d) => deAshby(d as never, f.nome));
}

async function buscar(admin: SupabaseClient, termos: string[]) {
  const avisos: string[] = [];
  const { data: fontes } = await admin.from("fontes").select("tipo, slug, nome").eq("ativa", true).limit(40);

  const tarefas: Promise<Vaga[]>[] = (fontes ?? []).map((f: Fonte) =>
    comCache(admin, `${f.tipo}:${f.slug}`, () => buscarFonte(f)).catch(() => {
      avisos.push(`Não deu para ler as vagas de ${f.nome} agora.`);
      return [];
    })
  );
  // Remotive tem busca por palavra: uma chamada por termo (com cache)
  for (const termo of termos) {
    const q = tokensDoTermo(termo).join(" ");
    if (!q) continue;
    tarefas.push(
      comCache(admin, `remotive:${q.slice(0, 120)}`, () =>
        baixarJson(`https://remotive.com/api/remote-jobs?search=${encodeURIComponent(q)}&limit=60`).then((d) => deRemotive(d as never))
      ).catch(() => {
        avisos.push("Não deu para ler as vagas da Remotive agora.");
        return [];
      }),
    );
  }

  const todas = (await Promise.all(tarefas)).flat();
  const casadas = todas.filter((v) => termos.some((t) => vagaCasaTermo(v, t)));
  const vagas = semRepetidas(casadas)
    .sort((a, b) => (b.publicada_em ?? "").localeCompare(a.publicada_em ?? ""))
    .slice(0, MAX_RESULTADO);
  return { vagas, avisos: [...new Set(avisos)] };
}

async function lerPagina(inicio: string): Promise<string> {
  // Segue no máximo 3 redirecionamentos, conferindo cada destino (nada de endereço interno)
  let url = inicio;
  let r: Response | undefined;
  for (let i = 0; i < 4; i++) {
    r = await fetch(url, {
      headers: { "User-Agent": AGENTE, Accept: "text/html,application/xhtml+xml" },
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    if (r.status < 300 || r.status >= 400) break;
    const proximo = new URL(r.headers.get("location") ?? "", url).toString();
    const destino = classificarLink(proximo);
    if (destino.tipo === "bloqueado") throw new Error(`O ${destino.site} não permite leitura automática. Copie o texto da vaga e use "Colar texto".`);
    if (destino.tipo === "invalido") throw new Error("HTTP redirecionamento inválido");
    url = proximo;
    r = undefined;
  }
  if (!r || !r.ok) throw new Error(`HTTP ${r?.status ?? "redirecionamentos"}`);
  if (!/text\/html|xhtml/i.test(r.headers.get("content-type") ?? "")) throw new Error("não é página");
  const leitor = r.body?.getReader();
  if (!leitor) return "";
  const partes: Uint8Array[] = [];
  let total = 0;
  while (total < 2_000_000) {
    const { done, value } = await leitor.read();
    if (done) break;
    partes.push(value);
    total += value.length;
  }
  await leitor.cancel().catch(() => {});
  const junto = new Uint8Array(total);
  let pos = 0;
  for (const p of partes) { junto.set(p.subarray(0, Math.min(p.length, total - pos)), pos); pos += p.length; if (pos >= total) break; }
  return new TextDecoder().decode(junto);
}

async function lerLink(endereco: string) {
  const destino = classificarLink(endereco);
  if (destino.tipo === "invalido") throw new Error("Link inválido. Use um endereço que começa com https://");
  if (destino.tipo === "bloqueado") {
    throw new Error(`O ${destino.site} não permite leitura automática. Copie o texto da vaga e use "Colar texto".`);
  }
  let vaga: Vaga | undefined;
  if (destino.tipo === "greenhouse") {
    const d = await baixarJson(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(destino.slug)}/jobs/${destino.id}`);
    vaga = deGreenhouse({ jobs: [d] }, destino.slug)[0];
  } else if (destino.tipo === "lever") {
    const d = await baixarJson(`https://api.lever.co/v0/postings/${encodeURIComponent(destino.slug)}/${encodeURIComponent(destino.id)}?mode=json`);
    vaga = deLever([d as never], destino.slug)[0];
  } else if (destino.tipo === "ashby") {
    const d = await baixarJson(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(destino.slug)}`);
    vaga = deAshby(d as never, destino.slug).find((v) => v.id === `ab-${destino.id}`);
  }
  if (vaga) return { titulo: vaga.titulo, empresa: vaga.empresa, local: vaga.local, descricao: vaga.descricao, link: vaga.link };

  const url = destino.tipo === "pagina" ? destino.url : endereco;
  const html = await lerPagina(url);
  const ld = lerJsonLd(html);
  if (ld && ld.descricao.length > 120) return { ...ld, descricao: ld.descricao.slice(0, MAX_DESCRICAO * 2), link: url };
  const corpo = html.match(/<main[\s\S]*<\/main>/i)?.[0] ?? html.match(/<body[\s\S]*<\/body>/i)?.[0] ?? html;
  const texto = htmlParaTexto(corpo).slice(0, MAX_DESCRICAO * 2);
  if (texto.length < 200) throw new Error('Essa página não mostra o texto da vaga para leitura. Use "Colar texto".');
  return { titulo: tituloDaPagina(html), empresa: "", local: "", descricao: texto, link: url };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return erro(req, "Use POST.", 405);

  const admin = clienteAdmin();
  if (!(await usuarioLogado(req, admin))) return erro(req, "Entre na sua conta para buscar vagas.", 401);
  const corpo = await lerCorpo(req, 20_000);
  if (!corpo) return erro(req, "Pedido inválido.");

  if (corpo.acao === "buscar") {
    const termos = (Array.isArray(corpo.termos) ? corpo.termos : [])
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 4);
    if (!termos.length) return json(req, { vagas: [], avisos: [] });
    try {
      return json(req, await buscar(admin, termos));
    } catch (e) {
      console.error("vagas:", e);
      return erro(req, "Não deu para buscar vagas agora. Tente de novo.", 502);
    }
  }

  if (corpo.acao === "ler-link") {
    try {
      const vaga = await lerLink(String(corpo.url ?? "").slice(0, 2000));
      return json(req, { vaga: { ...vaga, modalidade: detectarModalidade(vaga.local, vaga.titulo, normalizar(vaga.descricao.slice(0, 1500))) } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (/^HTTP|não é página|aborted|timed? ?out|error sending/i.test(msg) || !msg) {
        return erro(req, 'Não deu para abrir esse link. Copie o texto da vaga e use "Colar texto".', 422);
      }
      return erro(req, msg, 422);
    }
  }
  return erro(req, "Ação desconhecida.");
});
