// Edge Function "excluir-conta": apaga de verdade o PDF e o usuário.
// Perfil, buscas, currículo, candidaturas e cota da IA saem em cascata (on delete cascade).
import { clienteAdmin, cors, erro, json, usuarioLogado } from "../_compartilhado/http.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return erro(req, "Use POST.", 405);

  const admin = clienteAdmin();
  const usuario = await usuarioLogado(req, admin);
  if (!usuario) return erro(req, "Entre na sua conta para excluir.", 401);

  // 1. Arquivos da pasta do usuário no Storage
  const pasta = usuario.id;
  const { data: arquivos, error: erroLista } = await admin.storage.from("curriculos").list(pasta, { limit: 100 });
  if (erroLista) return erro(req, "Não deu para apagar o seu currículo agora. Nada foi excluído.", 500);
  if (arquivos?.length) {
    const { error } = await admin.storage.from("curriculos").remove(arquivos.map((a) => `${pasta}/${a.name}`));
    if (error) return erro(req, "Não deu para apagar o seu currículo agora. Nada foi excluído.", 500);
  }

  // 2. O usuário (o resto vai junto pelo cascade)
  const { error } = await admin.auth.admin.deleteUser(usuario.id);
  if (error) return erro(req, "O PDF foi apagado, mas a conta não. Tente de novo.", 500);

  console.log("conta excluída:", usuario.id);
  return json(req, { ok: true });
});
