import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router";
import "@fontsource-variable/plus-jakarta-sans";
import "./estilos/app.css";
import { ProvedorSessao } from "./lib/sessao";
import { App } from "./App";

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <HashRouter>
      <ProvedorSessao>
        <App />
      </ProvedorSessao>
    </HashRouter>
  </StrictMode>,
);
