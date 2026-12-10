// Ajudantes HTTP das Edge Functions: CORS, respostas JSON e usuário logado.
import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2";

const ORIGENS = (Deno.env.get("ORIGENS_PERMITIDAS") ??
  "https://marcos-vdl.github.io,http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

export function cors(req: Request): Record<string, string> {
  const origem = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGENS.includes(origem) ? origem : ORIGENS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

export function json(req: Request, corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...cors(req), "Content-Type": "application/json; charset=utf-8" },
  });
}

export const erro = (req: Request, mensagem: string, status = 400) => json(req, { erro: mensagem }, status);

/** Cliente com a chave secreta (só existe dentro da função, nunca no navegador). */
export function clienteAdmin(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL")!;
  let chave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!chave) {
    try {
      const chaves = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
      chave = chaves.default ?? Object.values(chaves)[0] ?? "";
    } catch { /* sem chave: a chamada falha com erro claro */ }
  }
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Confere o token do usuário. Devolve null se não estiver logado. */
export async function usuarioLogado(req: Request, admin: SupabaseClient): Promise<User | null> {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

/** Lê o corpo JSON com limite de tamanho. */
export async function lerCorpo(req: Request, limiteBytes = 200_000): Promise<Record<string, unknown> | null> {
  const texto = await req.text();
  if (texto.length > limiteBytes) return null;
  try {
    const obj = JSON.parse(texto);
    return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : null;
  } catch {
    return null;
  }
}
