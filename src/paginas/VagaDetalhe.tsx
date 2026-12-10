import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useDados } from "../lib/sessao";
import { compatibilidade, textoDaVaga } from "../lib/compatibilidade";
import type { Candidatura, Comparacao, Requisito, Vaga } from "../lib/tipos";
import { Anel, Mensagem, mensagemDe } from "../componentes/Comuns";
import { chave } from "./Vagas";

type VagaTela = Pick<Vaga, "titulo" | "empresa" | "local" | "descricao"> & Partial<Pick<Vaga, "link" | "fonte" | "modalidade">>;
export type EstadoVaga = { vaga: VagaTela; candidatura?: Candidatura };

function Requisitos({ titulo, itens }: { titulo: string; itens: Requisito[] }) {
  if (!itens.length) return null;
  return (
    <div>
      <h3>{titulo}</h3>
      <ul className="requisitos">
        {itens.map((r) => (
          <li key={r.requisito} className={r.tem ? "sim" : "nao"}>
            <span className="vis-oculto">{r.tem ? "Você tem:" : "Falta:"}</span>
            <strong>{r.requisito}</strong>
            {r.evidencia && <span className="dica"> — {r.evidencia}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function VagaDetalhe() {
  const estado = useLocation().state as EstadoVaga | null;
  const dados = useDados();
  const navegar = useNavigate();
  const [cvTexto, setCvTexto] = useState<string | null | undefined>(undefined);
  const [extras, setExtras] = useState<string[]>([]);
  const [candidatura, setCandidatura] = useState<Candidatura | undefined>(estado?.candidatura);
  const [comparacao, setComparacao] = useState<Comparacao | null>(estado?.candidatura?.analise ?? null);
  const [carta, setCarta] = useState(estado?.candidatura?.carta ?? "");
  const [ocupado, setOcupado] = useState<"" | "comparar" | "carta" | "salvar">("");
  const [descricaoToda, setDescricaoToda] = useState(false);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    Promise.all([dados.curriculo(), dados.candidaturas()]).then(([cv, cands]) => {
      setCvTexto(cv?.texto_extraido || null);
      setExtras(cv?.analise?.ia?.palavras_chave ?? []);
      if (!candidatura && estado) {
        const k = chave(estado.vaga.titulo, estado.vaga.empresa);
        const existente = cands.find((c) => chave(c.titulo, c.empresa) === k);
        if (existente) {
          setCandidatura(existente);
          if (existente.analise) setComparacao(existente.analise);
          if (existente.carta) setCarta(existente.carta);
        }
      }
    }).catch((e) => setErro(mensagemDe(e)));
  }, [dados]); // eslint-disable-line react-hooks/exhaustive-deps

  const rapida = useMemo(
    () => (estado && cvTexto ? compatibilidade(textoDaVaga(estado.vaga), cvTexto, extras) : null),
    [estado, cvTexto, extras],
  );

  if (!estado?.vaga) return <Navigate to="/" replace />;
  const v = estado.vaga;
  const paraIA = { titulo: v.titulo, empresa: v.empresa, local: v.local, descricao: v.descricao };

  async function comparar() {
    if (!cvTexto) return;
    setErro(""); setOk(""); setOcupado("comparar");
    try {
      const c = await dados.compararVaga(cvTexto, paraIA);
      setComparacao(c);
      if (candidatura) {
        await dados.atualizarCandidatura(candidatura.id, { analise: c, compatibilidade: c.nota });
        setCandidatura({ ...candidatura, analise: c, compatibilidade: c.nota });
      }
    } catch (e) { setErro(mensagemDe(e)); } finally { setOcupado(""); }
  }

  async function gerarCarta() {
    if (!cvTexto) return;
    setErro(""); setOk(""); setOcupado("carta");
    try {
      const texto = await dados.carta(cvTexto, paraIA);
      setCarta(texto);
      if (candidatura) await dados.atualizarCandidatura(candidatura.id, { carta: texto });
    } catch (e) { setErro(mensagemDe(e)); } finally { setOcupado(""); }
  }

  async function salvar() {
    setErro(""); setOk(""); setOcupado("salvar");
    const nota = comparacao?.nota ?? rapida?.nota ?? null;
    try {
      if (candidatura) {
        await dados.atualizarCandidatura(candidatura.id, { analise: comparacao, carta: carta.trim() || null, compatibilidade: nota });
        setOk("Candidatura atualizada.");
      } else {
        const nova = await dados.criarCandidatura({
          titulo: v.titulo.slice(0, 200) || "Vaga sem título", empresa: v.empresa.slice(0, 200), local: v.local.slice(0, 200),
          link: v.link && /^https?:\/\//.test(v.link) ? v.link : null, fonte: v.fonte ?? "manual", descricao: v.descricao.slice(0, 30000),
          compatibilidade: nota, analise: comparacao,
        });
        if (carta.trim()) await dados.atualizarCandidatura(nova.id, { carta: carta.trim().slice(0, 5000) });
        setCandidatura(nova);
        setOk("Salva nas candidaturas.");
      }
    } catch (e) { setErro(mensagemDe(e)); } finally { setOcupado(""); }
  }

  async function copiar() {
    try { await navigator.clipboard.writeText(carta); setOk("Carta copiada."); } catch { setErro("Não deu para copiar. Selecione o texto e copie."); }
  }

  const paragrafos = v.descricao.split("\n");
  const longa = paragrafos.length > 18;

  return (
    <section className="pilha detalhe">
      <button type="button" className="link-sec botao-link" onClick={() => navegar(-1)}>← Voltar</button>
      <div className="cabeca-pagina">
        <div>
          <h1>{v.titulo}</h1>
          <p className="texto-sec">{[v.empresa, v.local, v.fonte ? `via ${v.fonte}` : ""].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="linha-botoes">
          <button type="button" className="btn btn-p" onClick={salvar} disabled={ocupado === "salvar"}>
            {candidatura ? "Atualizar candidatura" : "Salvar nas candidaturas"}
          </button>
          {v.link && <a className="btn btn-s" href={v.link} target="_blank" rel="noopener noreferrer">Abrir vaga ↗</a>}
        </div>
      </div>
      <Mensagem tipo="ok">{ok}</Mensagem>
      <Mensagem tipo="erro">{erro}</Mensagem>
      {candidatura && <p className="dica">Esta vaga está nas suas <Link to="/candidaturas">candidaturas</Link>.</p>}

      {cvTexto === null && (
        <Mensagem tipo="info"><Link to="/curriculo">Envie seu currículo</Link> para ver a compatibilidade e gerar a carta.</Mensagem>
      )}

      <div className="grade-detalhe">
        <div className="pilha">
          <div className="cartao pilha">
            <div className="resumo-compat">
              <Anel valor={comparacao?.nota ?? rapida?.nota ?? null} tamanho={96} />
              <div>
                <h2>{comparacao ? "Análise da IA" : "Compatibilidade rápida"}</h2>
                <p className="texto-sec">
                  {comparacao ? comparacao.resumo
                    : rapida?.nota === null ? "A vaga cita poucas habilidades conhecidas. A análise com IA lê o texto todo."
                    : "Conta as habilidades da vaga que aparecem no seu currículo. A análise com IA lê os requisitos com calma."}
                </p>
              </div>
            </div>
            {!comparacao && rapida && (rapida.tem.length > 0 || rapida.falta.length > 0) && (
              <div className="chips">
                {rapida.tem.map((x) => <span key={x} className="chip tem">✓ {x}</span>)}
                {rapida.falta.map((x) => <span key={x} className="chip falta">Falta: {x}</span>)}
              </div>
            )}
            {comparacao && (
              <>
                <Requisitos titulo="Obrigatórios" itens={comparacao.obrigatorios} />
                <Requisitos titulo="Desejáveis" itens={comparacao.desejaveis} />
                {comparacao.sugestoes.length > 0 && (
                  <div>
                    <h3>Você tem, mas não escreveu</h3>
                    <ul className="lista-simples">{comparacao.sugestoes.map((s) => <li key={s}>{s}</li>)}</ul>
                  </div>
                )}
                {comparacao.palavras_faltando.length > 0 && (
                  <div>
                    <h3>Palavras da vaga que faltam no currículo</h3>
                    <div className="chips">{comparacao.palavras_faltando.map((p) => <span key={p} className="chip falta">{p}</span>)}</div>
                  </div>
                )}
              </>
            )}
            {cvTexto && (
              <button type="button" className={comparacao ? "btn btn-s" : "btn btn-p"} onClick={comparar} disabled={!!ocupado}>
                {ocupado === "comparar" ? "Analisando… (até 30 s)" : comparacao ? "Analisar de novo" : "Analisar com IA"}
              </button>
            )}
          </div>

          <div className="cartao pilha">
            <h2>Carta de apresentação</h2>
            {carta ? (
              <>
                <label className="campo"><span className="vis-oculto">Texto da carta</span>
                  <textarea value={carta} onChange={(e) => setCarta(e.target.value.slice(0, 5000))} rows={Math.min(18, carta.split("\n").length + 4)} />
                </label>
                <div className="linha-botoes">
                  <button type="button" className="btn btn-s" onClick={copiar}>Copiar</button>
                  <button type="button" className="btn btn-s" onClick={gerarCarta} disabled={!!ocupado || !cvTexto}>
                    {ocupado === "carta" ? "Escrevendo…" : "Gerar outra"}
                  </button>
                </div>
                <p className="dica">Revise e ajuste antes de enviar. Quem envia a candidatura é sempre você.</p>
              </>
            ) : (
              <>
                <p className="texto-sec">Uma carta curta, só com fatos do seu currículo, para colar no formulário ou no e-mail.</p>
                <button type="button" className="btn btn-s" onClick={gerarCarta} disabled={!!ocupado || !cvTexto}>
                  {ocupado === "carta" ? "Escrevendo… (até 30 s)" : "Gerar carta"}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="cartao descricao-vaga">
          <h2>Descrição da vaga</h2>
          <div className="texto-vaga">
            {(descricaoToda || !longa ? paragrafos : paragrafos.slice(0, 18)).map((p, i) => (p.trim() ? <p key={i}>{p}</p> : <br key={i} />))}
          </div>
          {longa && (
            <button type="button" className="link-sec botao-link" onClick={() => setDescricaoToda(!descricaoToda)}>
              {descricaoToda ? "Mostrar menos" : "Mostrar a descrição toda"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
