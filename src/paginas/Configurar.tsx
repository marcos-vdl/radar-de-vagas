import { variaveisFaltando } from "../lib/supabase";
import { useSessao } from "../lib/sessao";

export function Configurar() {
  const { entrarDemo } = useSessao();
  return (
    <main className="pagina">
      <section className="pilha largura-texto">
        <h1>Site em configuração</h1>
        <p className="texto-sec">O Radar de Vagas ainda não foi ligado ao banco de dados. Volte em alguns minutos.</p>
        <div><button type="button" className="btn btn-s" onClick={entrarDemo}>Ver demonstração</button></div>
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
