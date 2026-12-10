import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useDados, useSessao } from "../lib/sessao";
import { baixarArquivo } from "../lib/pdfCorrigido";
import { Mensagem, mensagemDe } from "../componentes/Comuns";

export function Conta() {
  const dados = useDados();
  const { sairDemo } = useSessao();
  const navegar = useNavigate();
  const [nome, setNome] = useState("");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [palavra, setPalavra] = useState("");
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState("");

  useEffect(() => {
    dados.nome().then(setNome).catch(() => {});
  }, [dados]);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setMsg(null);
    try {
      await dados.salvarNome(nome);
      setMsg({ tipo: "ok", texto: "Nome salvo." });
    } catch (err) {
      setMsg({ tipo: "erro", texto: mensagemDe(err) });
    } finally {
      setSalvando(false);
    }
  }

  async function exportar() {
    try {
      const tudo = await dados.exportar();
      baixarArquivo(new Blob([JSON.stringify(tudo, null, 2)], { type: "application/json" }), `radar-de-vagas-meus-dados-${new Date().toISOString().slice(0, 10)}.json`);
    } catch (err) {
      setMsg({ tipo: "erro", texto: mensagemDe(err) });
    }
  }

  async function excluir(e: FormEvent) {
    e.preventDefault();
    if (palavra.trim().toUpperCase() !== "EXCLUIR") return setErroExcluir('Digite EXCLUIR para confirmar.');
    setExcluindo(true);
    setErroExcluir("");
    try {
      await dados.excluirConta();
      navegar("/entrar", { replace: true });
    } catch (err) {
      setErroExcluir(mensagemDe(err));
      setExcluindo(false);
    }
  }

  return (
    <section className="conta">
      <h1>Minha conta</h1>
      {dados.demo && (
        <Mensagem tipo="info">Você está na demonstração. Nada aqui é salvo de verdade e tudo some ao fechar a aba.</Mensagem>
      )}
      <form className="form cartao" onSubmit={salvar}>
        <label className="campo">Seu nome
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoComplete="name" />
        </label>
        <label className="campo">E-mail
          <input value={dados.email} readOnly />
        </label>
        {msg && <Mensagem tipo={msg.tipo}>{msg.texto}</Mensagem>}
        <div className="linha-botoes">
          <button className="btn btn-p" type="submit" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
          <button className="btn btn-s" type="button" onClick={() => (dados.demo ? sairDemo() : dados.sair())}>
            {dados.demo ? "Sair da demonstração" : "Sair"}
          </button>
        </div>
      </form>

      <div className="cartao pilha">
        <h2>Seus dados</h2>
        <p className="texto-sec">
          Baixe tudo o que o Radar guarda sobre você (perfil, buscas, texto e análise do currículo, candidaturas) num
          arquivo JSON. Saiba mais no <Link to="/privacidade">aviso de privacidade</Link>.
        </p>
        <button className="btn btn-s" type="button" onClick={exportar}>Exportar meus dados</button>
      </div>

      <div className="cartao pilha zona-perigo">
        <h2>Excluir conta</h2>
        <p className="texto-sec">
          Apaga de vez o seu login, o PDF do currículo, as análises e todas as candidaturas. Não dá para desfazer.
        </p>
        {!confirmar ? (
          <button className="btn btn-perigo" type="button" onClick={() => setConfirmar(true)}>Excluir minha conta</button>
        ) : (
          <form className="form" onSubmit={excluir} noValidate>
            <label className="campo">Para confirmar, digite EXCLUIR
              <input value={palavra} onChange={(e) => setPalavra(e.target.value)} autoComplete="off" />
            </label>
            <Mensagem tipo="erro">{erroExcluir}</Mensagem>
            <div className="linha-botoes">
              <button className="btn btn-perigo" type="submit" disabled={excluindo}>{excluindo ? "Excluindo…" : "Excluir de vez"}</button>
              <button className="btn btn-s" type="button" onClick={() => { setConfirmar(false); setPalavra(""); setErroExcluir(""); }}>Cancelar</button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
