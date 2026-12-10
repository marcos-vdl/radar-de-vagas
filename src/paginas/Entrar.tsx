import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { supabase, enderecoDoSite } from "../lib/supabase";
import { useSessao } from "../lib/sessao";
import { traduzirErro, validarEmail, validarSenha } from "../lib/erros";
import { TelaAuth } from "../componentes/TelaAuth";

type Modo = "entrar" | "criar";

export function Entrar() {
  const { entrarDemo } = useSessao();
  const [modo, setModo] = useState<Modo>("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [enviando, setEnviando] = useState(false);

  function trocar(m: Modo) {
    setModo(m);
    setErro("");
    setSucesso("");
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setSucesso("");
    if (!validarEmail(email)) return setErro("Digite um e-mail válido.");
    if (modo === "criar") {
      if (!nome.trim()) return setErro("Digite seu nome.");
      const problema = validarSenha(senha);
      if (problema) return setErro(problema);
      if (!aceite) return setErro("Para criar a conta, aceite o aviso de privacidade.");
    } else if (!senha) {
      return setErro("Digite sua senha.");
    }

    setEnviando(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password: senha });
        if (error) setErro(traduzirErro(error.message));
      } else {
        const { data, error } = await supabase!.auth.signUp({
          email: email.trim(),
          password: senha,
          options: { data: { nome: nome.trim() }, emailRedirectTo: enderecoDoSite("confirmado") },
        });
        if (error) setErro(traduzirErro(error.message));
        else if (!data.session) {
          setSucesso(`Quase lá! Enviamos um link de confirmação para ${email.trim()}. Abra o e-mail para ativar a conta.`);
          setSenha("");
        }
      }
    } catch (err) {
      setErro(traduzirErro(err instanceof Error ? err.message : ""));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <TelaAuth titulo={modo === "entrar" ? "Entrar" : "Criar conta"}>
      <div className="seletor" role="tablist" aria-label="Entrar ou criar conta">
        <button type="button" role="tab" aria-selected={modo === "entrar"} onClick={() => trocar("entrar")}>Entrar</button>
        <button type="button" role="tab" aria-selected={modo === "criar"} onClick={() => trocar("criar")}>Criar conta</button>
      </div>

      <form className="form" onSubmit={enviar} noValidate>
        {modo === "criar" && (
          <label className="campo">Seu nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} />
          </label>
        )}
        <label className="campo">E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="campo">Senha
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
          />
          {modo === "criar" && <span className="dica">Pelo menos 8 caracteres, com letras e números.</span>}
        </label>

        {modo === "criar" && (
          <label className="check">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
            <span>
              Li o <Link to="/privacidade" target="_blank">aviso de privacidade</Link>: guardamos nome, e-mail,
              currículo e candidaturas só para o Radar funcionar. Quando peço análise com IA, o texto vai para o
              Google Gemini. Posso excluir tudo em "Minha conta".
            </span>
          </label>
        )}

        {erro && <p className="msg-erro" role="alert">{erro}</p>}
        {sucesso && <p className="msg-ok" role="status">{sucesso}</p>}

        <button className="btn btn-p" type="submit" disabled={enviando}>
          {enviando ? "Aguarde…" : modo === "entrar" ? "Entrar" : "Criar conta"}
        </button>
        {modo === "entrar" && <Link to="/recuperar" className="link-sec">Esqueci minha senha</Link>}
      </form>

      <div className="demo-caixa">
        <p><strong>Só quer conhecer?</strong> Veja o Radar funcionando com dados fictícios, sem cadastro.</p>
        <button type="button" className="btn btn-s" onClick={entrarDemo}>Ver demonstração</button>
      </div>
    </TelaAuth>
  );
}
