import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ErroAmigavel } from "../lib/repositorio";

/** Anel de compatibilidade (0 a 100). Sem nota mostra "—". */
export function Anel({ valor, tamanho = 64, rotulo = "compatível" }: { valor: number | null; tamanho?: number; rotulo?: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const cor = valor === null ? "#b9c3d1" : valor >= 70 ? "var(--verde)" : valor >= 45 ? "#d98a00" : "#c2413b";
  return (
    <div className="anel" style={{ width: tamanho, height: tamanho }} role="img"
      aria-label={valor === null ? "Compatibilidade sem dados suficientes" : `${valor}% ${rotulo}`}>
      <svg viewBox="0 0 64 64" width={tamanho} height={tamanho} aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#e9edf3" strokeWidth="7" />
        {valor !== null && (
          <circle cx="32" cy="32" r={r} fill="none" stroke={cor} strokeWidth="7" strokeLinecap="round"
            strokeDasharray={`${(c * valor) / 100} ${c}`} transform="rotate(-90 32 32)" />
        )}
      </svg>
      <span style={{ fontSize: tamanho * (valor === 100 ? 0.2 : 0.24) }}>{valor === null ? "—" : `${valor}%`}</span>
    </div>
  );
}

/** Abas acessíveis (setas do teclado trocam de aba). */
export function Abas<T extends string>({ abas, atual, aoTrocar, rotulo }: {
  abas: { id: T; nome: ReactNode }[];
  atual: T;
  aoTrocar: (id: T) => void;
  rotulo: string;
}) {
  const base = useId();
  return (
    <div className="seletor" role="tablist" aria-label={rotulo}>
      {abas.map((a, i) => (
        <button key={a.id} id={`${base}-${a.id}`} type="button" role="tab" aria-selected={atual === a.id}
          tabIndex={atual === a.id ? 0 : -1} onClick={() => aoTrocar(a.id)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            const prox = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
            aoTrocar(prox.id);
            (e.currentTarget.parentElement?.querySelector(`#${CSS.escape(`${base}-${prox.id}`)}`) as HTMLElement | null)?.focus();
          }}>
          {a.nome}
        </button>
      ))}
    </div>
  );
}

/** Menu "⋯" com opções. Fecha com Esc ou clicando fora. */
export function MenuMais({ rotulo, itens }: { rotulo: string; itens: { nome: string; acao: () => void; perigo?: boolean }[] }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fora); document.removeEventListener("keydown", esc); };
  }, [aberto]);
  return (
    <div className="menu" ref={caixa}>
      <button type="button" className="btn-icone" aria-label={rotulo} aria-expanded={aberto} onClick={() => setAberto(!aberto)}>⋯</button>
      {aberto && (
        <ul className="menu-lista">
          {itens.map((i) => (
            <li key={i.nome}>
              <button type="button" className={i.perigo ? "perigo" : ""} onClick={() => { setAberto(false); i.acao(); }}>{i.nome}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Mensagem({ tipo, children }: { tipo: "ok" | "erro" | "info"; children: ReactNode }) {
  if (!children) return null;
  const classe = tipo === "ok" ? "msg-ok" : tipo === "erro" ? "msg-erro" : "msg-info";
  return <p className={classe} role={tipo === "erro" ? "alert" : "status"}>{children}</p>;
}

export function quandoFoi(iso: string | null): string {
  if (!iso) return "";
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  if (dias < 30) return `há ${dias} dias`;
  return new Date(iso).toLocaleDateString("pt-BR");
}

export function mensagemDe(e: unknown): string {
  if (e instanceof ErroAmigavel) return e.message;
  console.error(e);
  return "Algo deu errado. Tente de novo.";
}
