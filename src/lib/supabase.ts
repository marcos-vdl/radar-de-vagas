import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
// Nome padrão do Supabase; o antigo (VITE_SUPABASE_CHAVE_PUBLICA) continua aceito
const chave = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_CHAVE_PUBLICA) as
  | string
  | undefined;

/** Quais variáveis faltam (usado só para mostrar no modo de desenvolvimento). */
export const variaveisFaltando: string[] = [
  ...(url ? [] : ["VITE_SUPABASE_URL"]),
  ...(chave ? [] : ["VITE_SUPABASE_PUBLISHABLE_KEY"]),
];

/** null quando o .env.local não foi preenchido: o app mostra como configurar. */
export const supabase: SupabaseClient | null =
  url && chave
    ? createClient(url, chave, {
        auth: {
          // PKCE: o código volta como ?code=..., sem brigar com o roteamento por #
          flowType: "pkce",
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;

/** Endereço do site para os links de e-mail (confirmação e troca de senha). */
export function enderecoDoSite(pagina?: string): string {
  const base = new URL(import.meta.env.BASE_URL, window.location.origin).toString();
  return pagina ? `${base}?pagina=${encodeURIComponent(pagina)}` : base;
}
