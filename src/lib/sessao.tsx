import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Estado = { sessao: Session | null; carregando: boolean };
const Contexto = createContext<Estado>({ sessao: null, carregando: true });

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ sessao: null, carregando: true });

  useEffect(() => {
    if (!supabase) {
      setEstado({ sessao: null, carregando: false });
      return;
    }
    supabase.auth.getSession().then(({ data }) => setEstado({ sessao: data.session, carregando: false }));
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setEstado({ sessao, carregando: false });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <Contexto.Provider value={estado}>{children}</Contexto.Provider>;
}

export const useSessao = () => useContext(Contexto);
