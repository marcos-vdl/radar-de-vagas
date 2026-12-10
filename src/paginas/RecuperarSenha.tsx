import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { supabase, enderecoDoSite } from "../lib/supabase";
import { traduzirErro, validarEmail } from "../lib/erros";
import { TelaAuth } from "../componentes/TelaAuth";

export function RecuperarSenha() {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    if (!validarEmail(email)) return setErro("Digite um e-mail válido.");
    setEnviando(true);
    const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: enderecoDoSite("nova-senha") });
    setEnviando(false);
    if (error) setErro(traduzirErro(error.message));
    else setEnviado(true);
  }

  return (
    <TelaAuth titulo="Trocar a senha">
      {enviado ? (
        <p className="msg-ok" role="status">
          Se existir uma conta com {email.trim()}, você vai receber um link para criar uma senha nova. Confira também o spam.
        </p>
      ) : (
        <form className="form" onSubmit={enviar} noValidate>
          <p className="texto-sec">Digite o e-mail da sua conta. Enviamos um link para você criar uma senha nova.</p>
          <label className="campo">E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          {erro && <p className="msg-erro" role="alert">{erro}</p>}
          <button className="btn btn-p" type="submit" disabled={enviando}>{enviando ? "Enviando…" : "Enviar link"}</button>
        </form>
      )}
      <Link to="/entrar" className="link-sec">Voltar para entrar</Link>
    </TelaAuth>
  );
}
