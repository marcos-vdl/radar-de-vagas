import { Link } from "react-router";
import { Logo } from "../componentes/Logo";
import { Rodape } from "../componentes/Rodape";

export function Privacidade() {
  return (
    <>
      <header className="topo">
        <div className="topo-dentro">
          <Link to="/" className="marca"><Logo /> Radar de Vagas</Link>
        </div>
      </header>
      <main className="pagina">
        <article className="pilha largura-texto aviso-privacidade">
          <h1>Aviso de privacidade</h1>
          <p className="texto-sec">Atualizado em 10/12/2026. Escrito em linguagem simples, seguindo a LGPD (Lei 13.709/2018).</p>

          <h2>Quem cuida dos dados</h2>
          <p>O Radar de Vagas é um projeto pessoal de Marcos Vinicius Dutra Lima, sem fins comerciais. Contato pelo <a href="https://devmarcosdutra.netlify.app/" target="_blank" rel="noopener">portfólio</a>.</p>

          <h2>O que guardamos e por quê</h2>
          <ul className="lista-simples">
            <li><strong>Nome e e-mail:</strong> para criar e proteger a sua conta.</li>
            <li><strong>PDF e texto do currículo:</strong> para mostrar a análise ATS e calcular a compatibilidade com as vagas.</li>
            <li><strong>Buscas e filtros:</strong> para mostrar as vagas que você procura.</li>
            <li><strong>Candidaturas, anotações e cartas:</strong> para o seu quadro de acompanhamento.</li>
          </ul>
          <p>Não pedimos CPF, documentos, endereço nem dados bancários. A base legal é o seu consentimento, dado ao criar a conta.</p>

          <h2>Onde ficam</h2>
          <p>
            No Supabase (banco de dados e arquivos). Cada pessoa só consegue ler os próprios dados: isso é garantido por
            regras no próprio banco, não só pela tela. O PDF fica numa pasta privada.
          </p>

          <h2>Inteligência artificial</h2>
          <p>
            Quando você clica em "Analisar com IA" ou "Gerar carta", o texto do currículo e da vaga é enviado ao Google
            Gemini. O projeto usa o plano gratuito do Gemini, e nesse plano o Google pode usar o conteúdo enviado para
            melhorar os produtos dele. Por isso a IA só roda quando você pede, e nunca enviamos o PDF, só o texto. Se não
            quiser, use apenas a análise ATS, que roda no seu navegador.
          </p>

          <h2>Vagas</h2>
          <p>
            As vagas vêm de páginas de carreira com acesso público oficial (Greenhouse, Lever, Ashby e Remotive). Não
            usamos robôs no LinkedIn, Indeed ou Gupy e nunca enviamos currículos por você.
          </p>

          <h2>Seus direitos</h2>
          <p>
            Em <strong>Minha conta</strong> você pode corrigir o nome, baixar todos os seus dados (JSON) e excluir a conta.
            A exclusão é real: apaga login, PDF, análises e candidaturas na hora. Cópias de segurança automáticas do
            provedor podem levar alguns dias para expirar.
          </p>

          <h2>Por quanto tempo</h2>
          <p>Enquanto a conta existir. O modo demonstração não guarda nada: os dados de exemplo somem ao fechar a aba.</p>

          <p><Link to="/" className="link-sec">← Voltar ao Radar de Vagas</Link></p>
        </article>
      </main>
      <Rodape />
    </>
  );
}
