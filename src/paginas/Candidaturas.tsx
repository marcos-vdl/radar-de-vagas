import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useDados } from "../lib/sessao";
import { ETAPAS, type Candidatura, type Etapa } from "../lib/tipos";
import { Abas, MenuMais, Mensagem, mensagemDe, quandoFoi } from "../componentes/Comuns";
import type { EstadoVaga } from "./VagaDetalhe";

type Aba = "andamento" | "concluidas";
const hoje = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD no fuso local
const dataBr = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");

function Edicao({ c, aoSalvar, aoCancelar }: { c: Candidatura; aoSalvar: (campos: Partial<Candidatura>) => void; aoCancelar: () => void }) {
  const [nota, setNota] = useState(c.nota ?? "");
  const [lembrete, setLembrete] = useState(c.lembrete_em ?? "");
  const [enviada, setEnviada] = useState(c.enviada_em ?? "");
  return (
    <form className="form edicao" onSubmit={(e) => { e.preventDefault(); aoSalvar({ nota: nota.trim().slice(0, 2000) || null, lembrete_em: lembrete || null, enviada_em: enviada || null }); }}>
      <label className="campo">Anotações
        <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={3} maxLength={2000} placeholder="ex. Falei com a recrutadora Ana" />
      </label>
      <label className="campo">Lembrete em
        <input type="date" value={lembrete} onChange={(e) => setLembrete(e.target.value)} />
      </label>
      <label className="campo">Enviada em
        <input type="date" value={enviada} onChange={(e) => setEnviada(e.target.value)} />
      </label>
      <div className="linha-botoes">
        <button className="btn btn-p" type="submit">Salvar</button>
        <button className="btn btn-s" type="button" onClick={aoCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

function NovaCandidatura({ aoCriar, aoCancelar }: { aoCriar: (t: string, e: string, l: string) => void; aoCancelar: () => void }) {
  const [titulo, setTitulo] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [link, setLink] = useState("");
  const [erro, setErro] = useState("");
  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!titulo.trim()) return setErro("Digite o cargo.");
    if (link.trim() && !/^https?:\/\//i.test(link.trim())) return setErro("O link precisa começar com https://");
    aoCriar(titulo.trim(), empresa.trim(), link.trim());
  }
  return (
    <form className="form cartao nova" onSubmit={enviar} noValidate>
      <h2>Nova candidatura</h2>
      <div className="tres-colunas">
        <label className="campo">Cargo<input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} autoFocus /></label>
        <label className="campo">Empresa<input value={empresa} onChange={(e) => setEmpresa(e.target.value)} maxLength={200} /></label>
        <label className="campo">Link (opcional)<input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" maxLength={2000} /></label>
      </div>
      <Mensagem tipo="erro">{erro}</Mensagem>
      <div className="linha-botoes">
        <button className="btn btn-p" type="submit">Adicionar em Salvas</button>
        <button className="btn btn-s" type="button" onClick={aoCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

export function Candidaturas() {
  const dados = useDados();
  const navegar = useNavigate();
  const [lista, setLista] = useState<Candidatura[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [aba, setAba] = useState<Aba>("andamento");
  const [editando, setEditando] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [arrastada, setArrastada] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Etapa | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    dados.candidaturas().then(setLista).catch((e) => setErro(mensagemDe(e))).finally(() => setCarregando(false));
  }, [dados]);

  async function atualizar(id: string, campos: Partial<Candidatura>) {
    const antes = lista;
    setLista(lista.map((c) => (c.id === id ? { ...c, ...campos } : c)));
    setErro("");
    try {
      await dados.atualizarCandidatura(id, campos);
    } catch (e) {
      setLista(antes);
      setErro(mensagemDe(e));
    }
  }

  async function mover(c: Candidatura, etapa: Etapa) {
    if (c.etapa === etapa) return;
    const extra = etapa === "enviada" && !c.enviada_em ? { enviada_em: hoje() } : {};
    await atualizar(c.id, { etapa, ...extra });
  }

  async function excluir(id: string) {
    setConfirmando(null);
    const antes = lista;
    setLista(lista.filter((c) => c.id !== id));
    try { await dados.excluirCandidatura(id); } catch (e) { setLista(antes); setErro(mensagemDe(e)); }
  }

  async function criar(titulo: string, empresa: string, link: string) {
    try {
      const nova = await dados.criarCandidatura({ titulo, empresa, local: "", link: link || null, fonte: "manual", descricao: null });
      setLista([nova, ...lista]);
      setCriando(false);
    } catch (e) { setErro(mensagemDe(e)); }
  }

  const abrirAnalise = (c: Candidatura) => {
    const estado: EstadoVaga = {
      vaga: { titulo: c.titulo, empresa: c.empresa, local: c.local, descricao: c.descricao ?? "", link: c.link ?? undefined, fonte: c.fonte },
      candidatura: c,
    };
    navegar("/vaga", { state: estado });
  };

  const soltar = (e: DragEvent, etapa: Etapa) => {
    e.preventDefault();
    setSobre(null);
    const c = lista.find((x) => x.id === (arrastada ?? e.dataTransfer.getData("text/plain")));
    setArrastada(null);
    if (c) mover(c, etapa);
  };

  const emAndamento = lista.filter((c) => !c.concluida);
  const concluidas = lista.filter((c) => c.concluida);
  const lembretes = emAndamento.filter((c) => c.lembrete_em && c.lembrete_em <= hoje());

  const cartao = (c: Candidatura) => {
    const indice = ETAPAS.findIndex((x) => x.id === c.etapa);
    const itens = [
      ...(c.link ? [{ nome: "Abrir vaga", acao: () => window.open(c.link!, "_blank", "noopener,noreferrer") }] : []),
      ...(c.descricao ? [{ nome: "Ver análise e carta", acao: () => abrirAnalise(c) }] : []),
      { nome: "Editar anotações e datas", acao: () => setEditando(c.id) },
      ...ETAPAS.filter((x) => x.id !== c.etapa && !c.concluida).map((x) => ({ nome: `Mover para ${x.nome}`, acao: () => mover(c, x.id) })),
      ...(c.concluida ? [{ nome: "Reabrir", acao: () => atualizar(c.id, { concluida: false }) }] : []),
      { nome: "Excluir", acao: () => setConfirmando(c.id), perigo: true },
    ];
    const lembreteHoje = c.lembrete_em && c.lembrete_em <= hoje() && !c.concluida;
    return (
      <article key={c.id} className={arrastada === c.id ? "cand arrastando" : "cand"} draggable={!c.concluida && editando !== c.id}
        onDragStart={(e) => { setArrastada(c.id); e.dataTransfer.setData("text/plain", c.id); e.dataTransfer.effectAllowed = "move"; }}
        onDragEnd={() => { setArrastada(null); setSobre(null); }}>
        <div className="cand-topo">
          <div>
            <h3>{c.titulo}</h3>
            <p className="dica">{c.empresa || "Empresa não informada"}</p>
          </div>
          <MenuMais rotulo={`Mais opções para ${c.titulo}`} itens={itens} />
        </div>
        <div className="chips">
          {c.compatibilidade !== null && <span className={c.compatibilidade >= 70 ? "chip tem" : "chip"}>{c.compatibilidade}% compatível</span>}
          {lembreteHoje && <span className="chip falta">Lembrete: {dataBr(c.lembrete_em)}</span>}
          {!lembreteHoje && c.lembrete_em && !c.concluida && <span className="chip">Lembrete: {dataBr(c.lembrete_em)}</span>}
          {c.enviada_em && <span className="chip">Enviada {dataBr(c.enviada_em)}</span>}
          {c.carta && <span className="chip">Com carta</span>}
        </div>
        {c.nota && editando !== c.id && <p className="cand-nota">{c.nota}</p>}
        {editando === c.id && (
          <Edicao c={c} aoCancelar={() => setEditando(null)} aoSalvar={(campos) => { setEditando(null); atualizar(c.id, campos); }} />
        )}
        {confirmando === c.id ? (
          <div className="confirmar" role="alert">
            <span>Excluir esta candidatura?</span>
            <div className="linha-botoes">
              <button type="button" className="btn btn-perigo" onClick={() => excluir(c.id)}>Excluir</button>
              <button type="button" className="btn btn-s" onClick={() => setConfirmando(null)}>Cancelar</button>
            </div>
          </div>
        ) : (
          <div className="cand-acoes">
            {c.concluida ? (
              <button type="button" className="btn btn-s" onClick={() => atualizar(c.id, { concluida: false })}>Reabrir</button>
            ) : (
              <>
                <button type="button" className="btn btn-s" onClick={() => atualizar(c.id, { concluida: true })}>Concluir</button>
                {indice < ETAPAS.length - 1 && (
                  <button type="button" className="btn btn-leve" onClick={() => mover(c, ETAPAS[indice + 1].id)}
                    aria-label={`Mover para ${ETAPAS[indice + 1].nome}`}>{ETAPAS[indice + 1].nome} →</button>
                )}
              </>
            )}
          </div>
        )}
        {c.concluida && <p className="dica">Criada {quandoFoi(c.criado_em)}</p>}
      </article>
    );
  };

  if (carregando) return <p className="texto-sec">Carregando…</p>;

  return (
    <section className="pilha">
      <div className="cabeca-pagina">
        <div>
          <h1>Candidaturas</h1>
          <p className="texto-sec">Arraste os cartões entre as colunas ou use o botão de cada um. Você sempre envia a candidatura por conta própria.</p>
        </div>
        {!criando && <button type="button" className="btn btn-p" onClick={() => setCriando(true)}>Nova candidatura</button>}
      </div>
      {criando && <NovaCandidatura aoCriar={criar} aoCancelar={() => setCriando(false)} />}
      <Mensagem tipo="erro">{erro}</Mensagem>
      {lembretes.length > 0 && (
        <Mensagem tipo="info">
          {lembretes.length === 1 ? "1 lembrete para hoje" : `${lembretes.length} lembretes para hoje`}: {lembretes.map((c) => c.titulo).join(", ")}.
        </Mensagem>
      )}

      <Abas<Aba> rotulo="Situação" atual={aba} aoTrocar={setAba} abas={[
        { id: "andamento", nome: `Em andamento (${emAndamento.length})` },
        { id: "concluidas", nome: `Concluídas (${concluidas.length})` },
      ]} />

      {aba === "andamento" ? (
        <div className="quadro">
          {ETAPAS.map((etapa) => {
            const daEtapa = emAndamento.filter((c) => c.etapa === etapa.id);
            return (
              <section key={etapa.id} className={sobre === etapa.id ? "coluna sobre" : "coluna"} aria-label={etapa.nome}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setSobre(etapa.id); }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSobre(null); }}
                onDrop={(e) => soltar(e, etapa.id)}>
                <h2>{etapa.nome} <span className="contador">{daEtapa.length}</span></h2>
                {daEtapa.map(cartao)}
                {!daEtapa.length && <p className="coluna-vazia">Solte um cartão aqui</p>}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="concluidas">
          {concluidas.length ? concluidas.map(cartao) : (
            <p className="texto-sec">Quando terminar um processo (com ou sem proposta), toque em Concluir no cartão e ele vem para cá.</p>
          )}
        </div>
      )}
    </section>
  );
}
