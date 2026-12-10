import { useEffect, useRef, useState, type DragEvent } from "react";
import { useDados } from "../lib/sessao";
import { checarATS, rotuloNota } from "../lib/ats";
import { baixarArquivo, gerarPdfCorrigido, versaoEmTexto } from "../lib/pdfCorrigido";
import type { Curriculo as TCurriculo, Problema } from "../lib/tipos";
import { Abas, Anel, Mensagem, mensagemDe, quandoFoi } from "../componentes/Comuns";

type Aba = "analise" | "ats" | "corrigida";
const MAX_BYTES = 5 * 1024 * 1024;
const NOME_GRAVIDADE = { alta: "Importante", media: "Médio", baixa: "Detalhe" };

function ListaProblemas({ itens }: { itens: Problema[] }) {
  if (!itens.length) return <p className="texto-sec">Nenhum problema encontrado.</p>;
  return (
    <ul className="problemas">
      {itens.map((p) => (
        <li key={p.titulo} className={`problema g-${p.gravidade}`}>
          <span className="selo">{NOME_GRAVIDADE[p.gravidade]}</span>
          <div><strong>{p.titulo}</strong>{p.detalhe && <p>{p.detalhe}</p>}</div>
        </li>
      ))}
    </ul>
  );
}

export function Curriculo() {
  const dados = useDados();
  const [cv, setCv] = useState<TCurriculo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [aba, setAba] = useState<Aba>("analise");
  const [lendo, setLendo] = useState(false);
  const [analisando, setAnalisando] = useState(false);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [arrastando, setArrastando] = useState(false);
  const [textoTodo, setTextoTodo] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

  useEffect(() => {
    dados.curriculo().then(setCv).catch((e) => setErro(mensagemDe(e))).finally(() => setCarregando(false));
  }, [dados]);

  async function receberArquivo(arquivo: File | undefined) {
    setErro("");
    setOk("");
    if (!arquivo) return;
    if (arquivo.type !== "application/pdf" && !arquivo.name.toLowerCase().endsWith(".pdf")) return setErro("Envie o currículo em PDF.");
    if (arquivo.size > MAX_BYTES) return setErro("O PDF passou de 5 MB. Exporte de novo com imagens menores.");
    setLendo(true);
    try {
      const { lerPdf } = await import("../lib/pdf");
      const leitura = await lerPdf(arquivo).catch(() => {
        throw new Error("pdf");
      });
      const ats = checarATS(leitura);
      const novo = await dados.enviarCurriculo(arquivo, leitura.texto, ats);
      setCv(novo);
      setAba("analise");
      setOk("Currículo lido. Veja abaixo o que o ATS encontrou.");
    } catch (e) {
      setErro(e instanceof Error && e.message === "pdf" ? "Não deu para abrir esse PDF. Ele pode estar protegido por senha ou corrompido." : mensagemDe(e));
    } finally {
      setLendo(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  async function analisarComIA() {
    if (!cv) return;
    setErro("");
    setAnalisando(true);
    try {
      const ia = await dados.analisarCurriculo(cv.texto_extraido);
      await dados.salvarAnaliseIA(ia);
      setCv({ ...cv, analise: { ...cv.analise!, ia, ia_em: new Date().toISOString() } });
    } catch (e) {
      setErro(mensagemDe(e));
    } finally {
      setAnalisando(false);
    }
  }

  async function baixarOriginal() {
    const url = await dados.linkPdfOriginal();
    if (url) window.open(url, "_blank", "noopener");
    else setErro("Não deu para gerar o link do PDF agora.");
  }

  async function baixarCorrigido() {
    const v = cv?.analise?.ia?.versao_corrigida;
    if (!v) return;
    const blob = await gerarPdfCorrigido(v);
    const nome = (v.nome || "curriculo").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    baixarArquivo(blob, `${nome}-corrigido.pdf`);
  }

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setOk("Texto copiado.");
    } catch {
      setErro("Não deu para copiar. Selecione o texto e copie manualmente.");
    }
  }

  const soltar = (e: DragEvent) => {
    e.preventDefault();
    setArrastando(false);
    receberArquivo(e.dataTransfer.files[0]);
  };

  const zona = (
    <div className={arrastando ? "zona-envio arrastando" : "zona-envio"}
      onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
      onDragLeave={() => setArrastando(false)} onDrop={soltar}>
      <strong>{lendo ? "Lendo o PDF…" : "Arraste o PDF aqui"}</strong>
      <span className="dica">ou</span>
      <label className="btn btn-p">
        Escolher arquivo
        <input ref={entrada} type="file" accept="application/pdf,.pdf" className="vis-oculto" disabled={lendo}
          onChange={(e) => receberArquivo(e.target.files?.[0])} />
      </label>
      <span className="dica">PDF de até 5 MB. A leitura do texto é feita aqui no seu navegador.</span>
    </div>
  );

  if (carregando) return <p className="texto-sec">Carregando…</p>;

  if (!cv) {
    return (
      <section className="pilha largura-texto">
        <h1>Seu currículo passa no ATS?</h1>
        <p className="texto-sec">
          ATS são os sistemas que as empresas usam para receber e filtrar currículos. Envie o seu e veja o que eles
          enxergam, o que melhorar e uma versão corrigida para baixar.
        </p>
        {zona}
        <Mensagem tipo="erro">{erro}</Mensagem>
      </section>
    );
  }

  const ats = cv.analise?.ats;
  const ia = cv.analise?.ia;
  const linhas = cv.texto_extraido.split("\n");
  const textoMostrado = textoTodo ? cv.texto_extraido : linhas.slice(0, 40).join("\n");

  return (
    <section className="pilha">
      <div className="cabeca-pagina">
        <div>
          <h1>Meu currículo</h1>
          <p className="texto-sec">{cv.arquivo_nome} · enviado {quandoFoi(cv.enviado_em)}</p>
        </div>
        <div className="linha-botoes">
          <label className="btn btn-s">
            {lendo ? "Lendo…" : "Trocar PDF"}
            <input ref={entrada} type="file" accept="application/pdf,.pdf" className="vis-oculto" disabled={lendo}
              onChange={(e) => receberArquivo(e.target.files?.[0])} />
          </label>
          {!dados.demo && <button type="button" className="btn btn-s" onClick={baixarOriginal}>Baixar original</button>}
        </div>
      </div>

      <Mensagem tipo="ok">{ok}</Mensagem>
      <Mensagem tipo="erro">{erro}</Mensagem>

      <Abas<Aba> rotulo="Partes da análise" atual={aba} aoTrocar={setAba} abas={[
        { id: "analise", nome: "Análise" },
        { id: "ats", nome: "O que o ATS lê" },
        { id: "corrigida", nome: "Versão corrigida" },
      ]} />

      {aba === "analise" && ats && (
        <div className="grade-cv">
          <div className="cartao resumo-nota">
            <Anel valor={ats.nota} tamanho={120} rotulo="de legibilidade" />
            <div>
              <h2>{rotuloNota(ats.nota)}</h2>
              <p className="texto-sec">Nota de leitura por ATS: estrutura, contato e formato. Cada ponto perdido tem um motivo ao lado.</p>
            </div>
            <ul className="checklist">
              {ats.secoes.map((s) => <li key={s.nome} className={s.achou ? "sim" : "nao"}>{s.nome}</li>)}
              <li className={ats.contato.email ? "sim" : "nao"}>E-mail</li>
              <li className={ats.contato.telefone ? "sim" : "nao"}>Telefone</li>
              <li className={ats.contato.linkedin ? "sim" : "nao"}>LinkedIn</li>
            </ul>
            <p className="dica">{ats.paginas} {ats.paginas === 1 ? "página" : "páginas"} · {ats.palavras} palavras</p>
          </div>
          <div className="pilha">
            <div className="cartao pilha">
              <h2>O que o ATS encontrou</h2>
              <ListaProblemas itens={ats.problemas} />
            </div>
            <div className="cartao pilha">
              <h2>Sugestões da IA</h2>
              {ia ? (
                <>
                  <p className="texto-sec">{ia.resumo}</p>
                  <ListaProblemas itens={ia.sugestoes} />
                  <p className="dica">Análise feita {quandoFoi(cv.analise?.ia_em ?? null)}.</p>
                  <button type="button" className="btn btn-s" onClick={analisarComIA} disabled={analisando}>
                    {analisando ? "Analisando… (até 30 s)" : "Analisar de novo"}
                  </button>
                </>
              ) : (
                <>
                  <p className="texto-sec">
                    A IA lê o conteúdo, sugere melhorias e monta uma versão corrigida em uma coluna. Ela não inventa
                    nada: só reorganiza o que já está no seu currículo.
                  </p>
                  <button type="button" className="btn btn-p" onClick={analisarComIA} disabled={analisando}>
                    {analisando ? "Analisando… (até 30 s)" : "Analisar com IA"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {aba === "ats" && (
        <div className="cartao pilha">
          <p className="texto-sec">É assim que um ATS costuma ler o seu PDF: linha a linha, da esquerda para a direita. Se algo aparece misturado ou faltando aqui, também vai faltar para o recrutador.</p>
          <pre className="texto-lido">{textoMostrado || "(nenhum texto encontrado)"}</pre>
          {linhas.length > 40 && (
            <button type="button" className="link-sec botao-link" onClick={() => setTextoTodo(!textoTodo)}>
              {textoTodo ? "Mostrar menos" : `Mostrar tudo (${linhas.length} linhas)`}
            </button>
          )}
        </div>
      )}

      {aba === "corrigida" && (
        ia ? (
          <div className="pilha">
            <div className="linha-botoes">
              <button type="button" className="btn btn-p" onClick={baixarCorrigido}>Baixar PDF corrigido</button>
              <button type="button" className="btn btn-s" onClick={() => copiar(versaoEmTexto(ia.versao_corrigida))}>Copiar texto</button>
            </div>
            <Mensagem tipo="info">Confira tudo antes de usar. A IA só reorganiza o que estava no seu currículo, mas quem responde pelo conteúdo é você.</Mensagem>
            <div className="antes-depois">
              <div className="cartao">
                <h2>Antes</h2>
                <pre className="texto-lido">{linhas.slice(0, 60).join("\n")}{linhas.length > 60 ? "\n…" : ""}</pre>
              </div>
              <div className="cartao">
                <h2>Depois</h2>
                <pre className="texto-lido depois">{versaoEmTexto(ia.versao_corrigida)}</pre>
              </div>
            </div>
          </div>
        ) : (
          <div className="cartao pilha largura-texto">
            <p className="texto-sec">A versão corrigida é montada pela IA. Rode a análise para gerar.</p>
            <button type="button" className="btn btn-p" onClick={analisarComIA} disabled={analisando}>
              {analisando ? "Analisando… (até 30 s)" : "Analisar com IA"}
            </button>
          </div>
        )
      )}
    </section>
  );
}
