import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { supabase } from "../lib/supabase";
import { useSessao } from "../lib/sessao";
import { traduzirErro, validarSenha } from "../lib/erros";
import { TelaAuth } from "../componentes/TelaAuth";

export function NovaSenha() {
  const { sessao } = useSessao();
  const navegar = useNavigate();
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const problema = validarSenha(senha);
    if (problema) return setErro(problema);
    if (senha !== repetir) return setErro("As duas senhas não são iguais.");
    setEnviando(true);
    const { error } = await supabase!.auth.updateUser({ password: senha });
    setEnviando(false);
    if (error) setErro(traduzirErro(error.message));
    else navegar("/", { replace: true });
  }

  if (!sessao) {
    return (
      <TelaAuth titulo="Link expirado">
        <p className="texto-sec">Esse link não vale mais. Peça um novo para trocar a senha.</p>
        <Link to="/recuperar" className="btn btn-p">Pedir novo link</Link>
      </TelaAuth>
    );
  }

  return (
    <TelaAuth titulo="Crie uma senha nova">
      <form className="form" onSubmit={enviar} noValidate>
        <label className="campo">Senha nova
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
          <span className="dica">Pelo menos 8 caracteres, com letras e números.</span>
        </label>
        <label className="campo">Repita a senha
          <input type="password" value={repetir} onChange={(e) => setRepetir(e.target.value)} autoComplete="new-password" />
        </label>
        {erro && <p className="msg-erro" role="alert">{erro}</p>}
        <button className="btn btn-p" type="submit" disabled={enviando}>{enviando ? "Salvando…" : "Salvar senha"}</button>
      </form>
    </TelaAuth>
  );
}
