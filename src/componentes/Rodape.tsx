import { Link } from "react-router";

export function Rodape({ escuro = false }: { escuro?: boolean }) {
  return (
    <footer className={escuro ? "rodape rodape-escuro" : "rodape"}>
      <span>© {new Date().getFullYear()} Radar de Vagas</span>
      <span aria-hidden="true">·</span>
      <span>
        Desenvolvido por{" "}
        <a href="https://devmarcosdutra.netlify.app/" target="_blank" rel="noopener">Marcos Dutra</a>
      </span>
      <span aria-hidden="true">·</span>
      <Link to="/privacidade">Privacidade</Link>
    </footer>
  );
}
