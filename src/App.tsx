import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router";
import { supabase } from "./lib/supabase";
import { useSessao } from "./lib/sessao";
import { Layout } from "./componentes/Layout";
import { Entrar } from "./paginas/Entrar";
import { RecuperarSenha } from "./paginas/RecuperarSenha";
import { NovaSenha } from "./paginas/NovaSenha";
import { Vagas } from "./paginas/Vagas";
import { VagaDetalhe } from "./paginas/VagaDetalhe";
import { AnalisarVaga } from "./paginas/AnalisarVaga";
import { Curriculo } from "./paginas/Curriculo";
import { Candidaturas } from "./paginas/Candidaturas";
import { Conta } from "./paginas/Conta";
import { Configurar } from "./paginas/Configurar";
import { Privacidade } from "./paginas/Privacidade";

export function App() {
  const { sessao, carregando, demo, dados } = useSessao();
  const navegar = useNavigate();
  const [aviso, setAviso] = useState("");

  // Links dos e-mails voltam como ?pagina=...&code=... (o Supabase troca o code pela sessão)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pagina = params.get("pagina");
    if (!pagina) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    if (pagina === "nova-senha") navegar("/nova-senha", { replace: true });
    if (pagina === "confirmado") setAviso("E-mail confirmado. Bem-vindo ao Radar de Vagas!");
  }, [navegar]);

  if (carregando) return <p className="carregando-tela">Carregando…</p>;
  const logado = !!dados && (demo || !!sessao);

  return (
    <Routes>
      <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/entrar" element={logado ? <Navigate to="/" replace /> : supabase ? <Entrar /> : <Configurar />} />
      <Route path="/recuperar" element={supabase ? <RecuperarSenha /> : <Configurar />} />
      <Route path="/nova-senha" element={supabase ? <NovaSenha /> : <Configurar />} />
      <Route element={logado ? <Layout aviso={aviso} aoFecharAviso={() => setAviso("")} /> : <Navigate to="/entrar" replace />}>
        <Route index element={<Vagas />} />
        <Route path="vaga" element={<VagaDetalhe />} />
        <Route path="analisar" element={<AnalisarVaga />} />
        <Route path="curriculo" element={<Curriculo />} />
        <Route path="candidaturas" element={<Candidaturas />} />
        <Route path="conta" element={<Conta />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
