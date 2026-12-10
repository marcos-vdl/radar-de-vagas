import { variaveisFaltando } from "../lib/supabase";

export function Configurar() {
  return (
    <main className="pagina">
      <section className="em-breve">
        <h1>Site em configuração</h1>
        <p>O Radar de Vagas ainda não foi ligado ao banco de dados. Volte em alguns minutos.</p>
        {import.meta.env.DEV && (
          <p className="msg-erro">
            Só aparece no seu computador: falta {variaveisFaltando.join(" e ")} no arquivo .env.local na raiz do
            projeto. Salve o arquivo e rode npm run dev de novo.
          </p>
        )}
      </section>
    </main>
  );
}
