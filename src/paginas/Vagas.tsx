import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useDados } from "../lib/sessao";
import {
  compatibilidade, detectarNivel, NOMES_MODALIDADE, NOMES_NIVEL, normalizar, textoDaVaga,
} from "../lib/compatibilidade";
import { FILTROS_PADRAO, type Filtros, type Modalidade, type Nivel, type Vaga } from "../lib/tipos";
import { Anel, Mensagem, mensagemDe, quandoFoi } from "../componentes/Comuns";

const MAX_TERMOS = 4;
const MODALIDADES: Modalidade[] = ["remoto", "hibrido", "presencial"];
const NIVEIS: Nivel[] = ["estagio", "junior", "pleno", "senior"];

type VagaComNota = Vaga & { nota: number | null; nivel: Nivel; nova: boolean };

export function Vagas() {
  const dados = useDados();
  const navegar = useNavigate();
  const [termos, setTermos] = useState<string[]>([]);
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_PADRAO);
  const [novoTermo, setNovoTermo] = useState("");
  const [vagas, setVagas] = useState<Vaga[]>([]);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [cvTexto, setCvTexto] = useState<string | null>(null);
  const [cvExtras, setCvExtras] = useState<string[]>([]);
  const [visitaAnterior, setVisitaAnterior] = useState<string | null>(null);
  const [salvas, setSalvas] = useState<Set<string>>(new Set());
  const [pronto, setPronto] = useState(false);
  const [buscando, setBuscando] = useState(true);
  const [erro, setErro] = useState("");
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const primeira = useRef(true);

  // Carrega busca salva, currículo e candidaturas já salvas
  useEffect(() => {
    let vivo = true;
    Promise.all([dados.busca(), dados.curriculo(), dados.candidaturas()])
      .then(([b, cv, cands]) => {
        if (!vivo) return;
        setTermos(b.termos);
        setFiltros(b.filtros);
        setVisitaAnterior(b.ultima_visita);
        setCvTexto(cv?.texto_extraido || null);
        setCvExtras(cv?.analise?.ia?.palavras_chave ?? []);
        setSalvas(new Set(cands.map((c) => chave(c.titulo, c.empresa))));
        setPronto(true);
        dados.salvarBusca({ ultima_visita: new Date().toISOString() }).catch(() => {});
      })
      .catch((e) => { setErro(mensagemDe(e)); setBuscando(false); });
    return () => { vivo = false; };
  }, [dados]);

  // Busca quando os termos mudam
  useEffect(() => {
    if (!pronto) return;
    if (!termos.length) { setVagas([]); setAvisos([]); setBuscando(false); return; }
    let vivo = true;
    setBuscando(true);
    setErro("");
    dados.buscarVagas(termos)
      .then((r) => { if (vivo) { setVagas(r.vagas); setAvisos(r.avisos); } })
      .catch((e) => vivo && setErro(mensagemDe(e)))
      .finally(() => vivo && setBuscando(false));
    return () => { vivo = false; };
  }, [termos, pronto, dados]);

  // Guarda termos e filtros (com pequeno atraso para não gravar a cada clique)
  useEffect(() => {
    if (!pronto) return;
    if (primeira.current) { primeira.current = false; return; }
    const t = setTimeout(() => dados.salvarBusca({ termos, filtros }).catch(() => {}), 600);
    return () => clearTimeout(t);
  }, [termos, filtros, pronto, dados]);

  const lista: VagaComNota[] = useMemo(() => {
    const agora = Date.now();
    const local = normalizar(filtros.local.trim());
    const r = vagas.map((v) => ({
      ...v,
      nota: cvTexto ? compatibilidade(textoDaVaga(v), cvTexto, cvExtras).nota : null,
      nivel: detectarNivel(v.titulo),
      nova: !!(visitaAnterior && v.publicada_em && v.publicada_em > visitaAnterior),
    })).filter((v) =>
      (!filtros.modalidades.length || filtros.modalidades.includes(v.modalidade)) &&
      (!filtros.niveis.length || filtros.niveis.includes(v.nivel)) &&
      (!local || normalizar(v.local).includes(local)) &&
      (!filtros.dias || (v.publicada_em && agora - new Date(v.publicada_em).getTime() <= filtros.dias * 86400000)) &&
      (!filtros.compat_min || (v.nota ?? 0) >= filtros.compat_min)
    );
    return filtros.ordem === "compatibilidade"
      ? r.sort((a, b) => (b.nota ?? -1) - (a.nota ?? -1))
      : r.sort((a, b) => (b.publicada_em ?? "").localeCompare(a.publicada_em ?? ""));
  }, [vagas, filtros, cvTexto, cvExtras, visitaAnterior]);

  function adicionar(e: FormEvent) {
    e.preventDefault();
    const t = novoTermo.trim().replace(/\s+/g, " ").slice(0, 60);
    if (!t || termos.length >= MAX_TERMOS) return;
    if (termos.some((x) => normalizar(x) === normalizar(t))) { setNovoTermo(""); return; }
    setTermos([...termos, t]);
    setNovoTermo("");
  }

  const alternar = <T,>(lista: T[], item: T) => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);

  async function salvar(v: VagaComNota) {
    try {
      await dados.criarCandidatura({
        titulo: v.titulo.slice(0, 200), empresa: v.empresa.slice(0, 200), local: v.local.slice(0, 200),
        link: v.link || null, fonte: v.fonte, descricao: v.descricao.slice(0, 30000), compatibilidade: v.nota,
      });
      setSalvas(new Set([...salvas, chave(v.titulo, v.empresa)]));
    } catch (e) {
      setErro(mensagemDe(e));
    }
  }

  return (
    <div className="vagas">
      <section className="cartao busca-caixa">
        <div className="linha-entre">
          <h2>O que você procura</h2>
          <span className="dica">{termos.length} de {MAX_TERMOS} buscas</span>
        </div>
        <form className="termos" onSubmit={adicionar}>
          {termos.map((t) => (
            <span key={t} className="busca">
              {t}
              <button type="button" aria-label={`Remover ${t}`} onClick={() => setTermos(termos.filter((x) => x !== t))}>×</button>
            </span>
          ))}
          {termos.length < MAX_TERMOS && (
            <label className="termo-novo">
              <span className="vis-oculto">Adicionar busca</span>
              <input value={novoTermo} onChange={(e) => setNovoTermo(e.target.value)} maxLength={60}
                placeholder="Adicionar: ex. Desenvolvedor React, Analista de Dados" />
              <button className="btn btn-p" type="submit">Adicionar</button>
            </label>
          )}
        </form>
        <p className="dica">Só aparecem vagas com estas palavras no cargo, então nada fora da sua área. Até 4 buscas; para trocar, toque no × e adicione outra.</p>
      </section>

      <aside className={filtrosAbertos ? "cartao filtros aberto" : "cartao filtros"} aria-label="Filtros">
        <h2>Filtros</h2>
        <button type="button" className="btn btn-s alternar-filtros" aria-expanded={filtrosAbertos} onClick={() => setFiltrosAbertos(!filtrosAbertos)}>
          {filtrosAbertos ? "Esconder filtros" : `Filtros${contarFiltros(filtros) ? ` (${contarFiltros(filtros)})` : ""}`}
        </button>
        <fieldset className="campo">
          <legend>Onde</legend>
          <div className="chips">
            {MODALIDADES.map((m) => (
              <button key={m} type="button" className={filtros.modalidades.includes(m) ? "chip chip-on" : "chip"} aria-pressed={filtros.modalidades.includes(m)}
                onClick={() => setFiltros({ ...filtros, modalidades: alternar(filtros.modalidades, m) })}>{NOMES_MODALIDADE[m]}</button>
            ))}
          </div>
        </fieldset>
        <fieldset className="campo">
          <legend>Nível</legend>
          <div className="chips">
            {NIVEIS.map((n) => (
              <button key={n} type="button" className={filtros.niveis.includes(n) ? "chip chip-on" : "chip"} aria-pressed={filtros.niveis.includes(n)}
                onClick={() => setFiltros({ ...filtros, niveis: alternar(filtros.niveis, n) })}>{NOMES_NIVEL[n]}</button>
            ))}
          </div>
        </fieldset>
        <label className="campo">Cidade ou país
          <input value={filtros.local} onChange={(e) => setFiltros({ ...filtros, local: e.target.value.slice(0, 80) })} placeholder="ex. Goiânia, Brasil" />
        </label>
        <label className="campo">Compatibilidade mínima
          <select value={filtros.compat_min} onChange={(e) => setFiltros({ ...filtros, compat_min: Number(e.target.value) })}>
            <option value={0}>Mostrar todas</option>
            <option value={40}>40% ou mais</option>
            <option value={60}>60% ou mais</option>
            <option value={80}>80% ou mais</option>
          </select>
        </label>
        <label className="campo">Publicada
          <select value={filtros.dias} onChange={(e) => setFiltros({ ...filtros, dias: Number(e.target.value) })}>
            <option value={0}>Qualquer data</option>
            <option value={3}>Últimos 3 dias</option>
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
          </select>
        </label>
        <label className="campo">Ordenar por
          <select value={filtros.ordem} onChange={(e) => setFiltros({ ...filtros, ordem: e.target.value as Filtros["ordem"] })}>
            <option value="compatibilidade">Mais compatíveis</option>
            <option value="data">Mais recentes</option>
          </select>
        </label>
        <button type="button" className="link-sec botao-link" onClick={() => setFiltros({ ...FILTROS_PADRAO, ordem: filtros.ordem })}>Limpar filtros</button>
      </aside>

      <section className="lista-vagas" aria-live="polite" aria-busy={buscando}>
        <div className="linha-entre">
          <h1>{buscando ? "Buscando vagas…" : `${lista.length} ${lista.length === 1 ? "vaga" : "vagas"} para você`}</h1>
          <Link to="/analisar" className="btn btn-s">Analisar vaga de outro site</Link>
        </div>
        {!cvTexto && pronto && (
          <Mensagem tipo="info"><Link to="/curriculo">Envie seu currículo</Link> para ver a compatibilidade com cada vaga.</Mensagem>
        )}
        <Mensagem tipo="erro">{erro}</Mensagem>
        {avisos.map((a) => <Mensagem key={a} tipo="info">{a}</Mensagem>)}

        {pronto && !termos.length && (
          <div className="vazio">
            <h2>Comece dizendo o que você procura</h2>
            <p className="texto-sec">Adicione até 4 buscas, como "Desenvolvedor React" ou "Analista de Dados Júnior".</p>
          </div>
        )}
        {pronto && !!termos.length && !buscando && !lista.length && !erro && (
          <div className="vazio">
            <h2>Nenhuma vaga com essas buscas e filtros</h2>
            <p className="texto-sec">Tente palavras mais gerais (ex. "React" em vez de "Desenvolvedor React Júnior") ou limpe os filtros.</p>
          </div>
        )}

        {lista.map((v) => {
          const salva = salvas.has(chave(v.titulo, v.empresa));
          return (
            <article key={v.id} className="vaga">
              <Anel valor={v.nota} />
              <div className="vaga-info">
                <h3>
                  <button type="button" className="titulo-vaga" onClick={() => navegar("/vaga", { state: { vaga: v } })}>{v.titulo}</button>
                  {v.nova && <span className="selo-novo">Nova</span>}
                </h3>
                <p className="vaga-empresa">{v.empresa}</p>
                <p className="dica">
                  {[v.local, NOMES_MODALIDADE[v.modalidade] !== "Não informado" ? NOMES_MODALIDADE[v.modalidade] : "",
                    v.nivel !== "indefinido" ? NOMES_NIVEL[v.nivel] : "", v.publicada_em ? `publicada ${quandoFoi(v.publicada_em)}` : "", `via ${v.fonte}`]
                    .filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="vaga-acoes">
                <button type="button" className="btn btn-p" onClick={() => navegar("/vaga", { state: { vaga: v } })}>Ver análise</button>
                <button type="button" className="btn btn-s" disabled={salva} onClick={() => salvar(v)}>{salva ? "Salva ✓" : "Salvar"}</button>
                {v.link && <a className="link-sec" href={v.link} target="_blank" rel="noopener noreferrer">Abrir vaga ↗</a>}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

function contarFiltros(f: Filtros) {
  return f.modalidades.length + f.niveis.length + (f.local.trim() ? 1 : 0) + (f.dias ? 1 : 0) + (f.compat_min ? 1 : 0);
}

export const chave = (titulo: string, empresa: string) => `${normalizar(titulo).trim()}|${normalizar(empresa).trim()}`;
