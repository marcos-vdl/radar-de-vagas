import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { criarRepositorioReal, type Repositorio } from "./repositorio";
import { criarRepositorioDemo, limparDemo } from "./demo";

type Estado = {
  sessao: Session | null;
  carregando: boolean;
  demo: boolean;
  entrarDemo: () => void;
  sairDemo: () => void;
  dados: Repositorio | null;
};

const Contexto = createContext<Estado>({
  sessao: null, carregando: true, demo: false, entrarDemo: () => {}, sairDemo: () => {}, dados: null,
});

const CHAVE_DEMO = "radar-modo-demo";
const lerDemo = () => {
  try { return sessionStorage.getItem(CHAVE_DEMO) === "1"; } catch { return false; }
};

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [demo, setDemo] = useState(lerDemo);

  useEffect(() => {
    if (!supabase) {
      setCarregando(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setCarregando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => {
      setSessao(s);
      setCarregando(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const sairDemo = () => {
    try { sessionStorage.removeItem(CHAVE_DEMO); } catch { /* nada */ }
    limparDemo();
    setDemo(false);
  };
  const entrarDemo = () => {
    try { sessionStorage.setItem(CHAVE_DEMO, "1"); } catch { /* só nesta tela */ }
    setDemo(true);
  };

  const usuarioId = sessao?.user.id;
  const email = sessao?.user.email ?? "";
  const dados = useMemo<Repositorio | null>(() => {
    if (demo) return criarRepositorioDemo(sairDemo);
    if (supabase && usuarioId) return criarRepositorioReal(supabase, usuarioId, email);
    return null;
  }, [demo, usuarioId, email]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Contexto.Provider value={{ sessao, carregando, demo, entrarDemo, sairDemo, dados }}>
      {children}
    </Contexto.Provider>
  );
}

export const useSessao = () => useContext(Contexto);

/** Repositório de dados da pessoa logada (ou da demonstração). Só use dentro das telas protegidas. */
export function useDados(): Repositorio {
  const { dados } = useContext(Contexto);
  if (!dados) throw new Error("useDados fora de uma tela logada");
  return dados;
}
