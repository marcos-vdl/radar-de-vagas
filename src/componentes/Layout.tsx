import { NavLink, Outlet, useNavigate } from "react-router";
import { useSessao } from "../lib/sessao";
import { Logo } from "./Logo";
import { Rodape } from "./Rodape";

type Props = { aviso?: string; aoFecharAviso?: () => void };

export function Layout({ aviso, aoFecharAviso }: Props) {
  const { demo, sairDemo } = useSessao();
  const navegar = useNavigate();
  const classe = ({ isActive }: { isActive: boolean }) => (isActive ? "aba ativa" : "aba");
  return (
    <>
      <a className="pular" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById("conteudo")?.focus(); }}>
        Pular para o conteúdo
      </a>
      <header className="topo">
        <div className="topo-dentro">
          <NavLink to="/" className="marca"><Logo /> Radar de Vagas</NavLink>
          <nav className="abas" aria-label="Seções">
            <NavLink to="/" end className={classe}>Vagas</NavLink>
            <NavLink to="/curriculo" className={classe}>Meu currículo</NavLink>
            <NavLink to="/candidaturas" className={classe}>Candidaturas</NavLink>
          </nav>
          <NavLink to="/conta" className={({ isActive }) => (isActive ? "conta-link ativa" : "conta-link")}>Minha conta</NavLink>
        </div>
      </header>
      {demo && (
        <div className="faixa-demo" role="note">
          <span><strong>Modo demonstração:</strong> dados fictícios, nada é salvo e a IA responde com exemplos prontos.</span>
          <button type="button" className="btn btn-leve" onClick={() => { sairDemo(); navegar("/entrar"); }}>Criar minha conta</button>
        </div>
      )}
      {aviso && (
        <div className="aviso-faixa" role="status">
          <span>{aviso}</span>
          <button type="button" onClick={aoFecharAviso} aria-label="Fechar aviso">×</button>
        </div>
      )}
      <main id="conteudo" tabIndex={-1} className="pagina">
        <Outlet />
      </main>
      <Rodape />
    </>
  );
}
