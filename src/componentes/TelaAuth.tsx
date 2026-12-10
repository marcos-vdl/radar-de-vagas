import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { Rodape } from "./Rodape";

export function TelaAuth({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="auth">
      <section className="auth-lado" aria-hidden="true">
        <div className="marca marca-grande"><Logo tamanho={36} /> Radar de Vagas</div>
        <p className="auth-frase">Vagas da sua área, a sua compatibilidade com cada uma e todas as candidaturas num lugar só.</p>
        <ul className="auth-lista">
          <li>Busca em páginas de carreira públicas</li>
          <li>Seu currículo lido como um ATS lê</li>
          <li>Quadro para acompanhar cada candidatura</li>
        </ul>
      </section>
      <main className="auth-caixa">
        <h1>{titulo}</h1>
        {children}
        <Rodape />
      </main>
    </div>
  );
}
