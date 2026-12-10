import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { useSessao } from "../lib/sessao";
import { traduzirErro } from "../lib/erros";

export function Conta() {
  const { sessao } = useSessao();
  const [nome, setNome] = useState("");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!sessao) return;
    supabase!.from("perfis").select("nome").eq("id", sessao.user.id).single()
      .then(({ data }) => setNome(data?.nome ?? ""));
  }, [sessao]);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!sessao) return;
    setSalvando(true);
    setMsg(null);
    const { error } = await supabase!.from("perfis").update({ nome: nome.trim().slice(0, 120) }).eq("id", sessao.user.id);
    setSalvando(false);
    setMsg(error ? { tipo: "erro", texto: traduzirErro(error.message) } : { tipo: "ok", texto: "Nome salvo." });
  }

  return (
    <section className="conta">
      <h1>Minha conta</h1>
      <form className="form cartao" onSubmit={salvar}>
        <label className="campo">Seu nome
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoComplete="name" />
        </label>
        <label className="campo">E-mail
          <input value={sessao?.user.email ?? ""} readOnly />
        </label>
        {msg && <p className={msg.tipo === "ok" ? "msg-ok" : "msg-erro"} role={msg.tipo === "ok" ? "status" : "alert"}>{msg.texto}</p>}
        <div className="linha-botoes">
          <button className="btn btn-p" type="submit" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
          <button className="btn btn-s" type="button" onClick={() => supabase!.auth.signOut()}>Sair</button>
        </div>
      </form>
      <div className="cartao">
        <h2>Seus dados</h2>
        <p className="texto-sec">
          Exportar os seus dados e excluir a conta de vez (com o currículo e as candidaturas) chegam na etapa 5.
        </p>
      </div>
    </section>
  );
}
