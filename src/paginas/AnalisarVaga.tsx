import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useDados } from "../lib/sessao";
import { VAGAS_DEMO } from "../lib/demo";
import { Abas, Mensagem, mensagemDe } from "../componentes/Comuns";
import type { EstadoVaga } from "./VagaDetalhe";

type Aba = "texto" | "link";

export function AnalisarVaga() {
  const dados = useDados();
  const navegar = useNavigate();
  const [aba, setAba] = useState<Aba>("texto");
  const [titulo, setTitulo] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [texto, setTexto] = useState("");
  const [url, setUrl] = useState("");
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState("");

  const abrir = (estado: EstadoVaga) => navegar("/vaga", { state: estado });

  function enviarTexto(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const t = texto.trim();
    if (t.length < 120) return setErro("Cole o texto completo da vaga (pelo menos algumas linhas com os requisitos).");
    abrir({ vaga: { titulo: titulo.trim() || "Vaga colada", empresa: empresa.trim(), local: "", descricao: t.slice(0, 30000), fonte: "Texto colado" } });
  }

  async function enviarLink(e: FormEvent) {
    e.preventDefault();
    setErro("");
    if (!/^https:\/\//i.test(url.trim())) return setErro("Cole o endereço completo, começando com https://");
    setLendo(true);
    try {
      const v = await dados.lerLink(url.trim());
      abrir({ vaga: { ...v, fonte: "Link" } });
    } catch (e2) {
      setErro(mensagemDe(e2));
    } finally {
      setLendo(false);
    }
  }

  function exemplo() {
    const v = VAGAS_DEMO[0];
    setTitulo(v.titulo);
    setEmpresa(v.empresa);
    setTexto(v.descricao);
  }

  return (
    <section className="pilha largura-texto">
      <h1>Analisar uma vaga</h1>
      <p className="texto-sec">
        Viu uma vaga no LinkedIn, na Gupy ou num grupo? Cole o texto e veja a compatibilidade com o seu currículo. Links
        de páginas de carreira (Greenhouse, Lever, Ashby e sites de empresas) também funcionam.
      </p>
      <Abas<Aba> rotulo="Como enviar a vaga" atual={aba} aoTrocar={(a) => { setAba(a); setErro(""); }}
        abas={[{ id: "texto", nome: "Colar texto" }, { id: "link", nome: "Colar link" }]} />

      {aba === "texto" ? (
        <form className="form cartao" onSubmit={enviarTexto} noValidate>
          <div className="duas-colunas">
            <label className="campo">Cargo
              <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} placeholder="ex. Desenvolvedor React" />
            </label>
            <label className="campo">Empresa (opcional)
              <input value={empresa} onChange={(e) => setEmpresa(e.target.value)} maxLength={200} />
            </label>
          </div>
          <label className="campo">Texto da vaga
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={12} maxLength={30000}
              placeholder="Cole aqui a descrição, as responsabilidades e os requisitos." />
          </label>
          <Mensagem tipo="erro">{erro}</Mensagem>
          <div className="linha-botoes">
            <button className="btn btn-p" type="submit">Analisar</button>
            {dados.demo && <button className="btn btn-s" type="button" onClick={exemplo}>Usar vaga de exemplo</button>}
          </div>
        </form>
      ) : (
        <form className="form cartao" onSubmit={enviarLink} noValidate>
          <label className="campo">Link da vaga
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" maxLength={2000} />
            <span className="dica">LinkedIn, Indeed e Gupy não permitem leitura automática: para essas, use "Colar texto".</span>
          </label>
          <Mensagem tipo="erro">{erro}</Mensagem>
          <button className="btn btn-p" type="submit" disabled={lendo}>{lendo ? "Lendo a página…" : "Ler vaga"}</button>
        </form>
      )}
    </section>
  );
}
