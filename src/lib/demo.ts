// Modo demonstração: tudo fictício, guardado só nesta aba do navegador.
// Nenhum dado sai do computador e a IA responde com exemplos prontos ou cálculos locais.
import { checarATS } from "./ats";
import { compatibilidade, normalizar } from "./compatibilidade";
import { ErroAmigavel, type Repositorio } from "./repositorio";
import {
  FILTROS_PADRAO, type AnaliseIA, type Busca, type Candidatura, type Curriculo, type Vaga,
} from "./tipos";

const CHAVE = "radar-demo";
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
const diasAtras = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
const dataDaqui = (d: number) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);

export const CURRICULO_DEMO = `Lucas Moreira (pessoa fictícia)
Desenvolvedor Front-end Júnior
lucas.exemplo@email.com | (62) 99999-0000 | linkedin.com/in/lucas-exemplo | Goiânia - GO

Resumo
Desenvolvedor front-end com 1 ano e meio de experiência criando telas em React e TypeScript.
Gosto de interfaces rápidas e acessíveis e de trabalhar perto de produto.

Experiência
Desenvolvedor Front-end Júnior - Loja Fictícia Ltda
03/2025 - atual
Criei o novo checkout em React e TypeScript, reduzindo o tempo de carregamento em 35%.
Integrei APIs REST e escrevi testes com Vitest para os componentes principais.
Participei das cerimônias de Scrum e das revisões de código no GitHub.

Estagiário de Desenvolvimento - Agência Exemplo
06/2024 - 02/2025
Montei landing pages em HTML, CSS e JavaScript para clientes do varejo.
Ajustei páginas para SEO e para celular.

Formação
Análise e Desenvolvimento de Sistemas - Faculdade Exemplo - 2023 a 2025

Habilidades
React, TypeScript, JavaScript, HTML, CSS, Tailwind, Node.js, Git, Vitest, Figma

Idiomas
Inglês intermediário (leitura técnica)`;

const ANALISE_DEMO: AnaliseIA = {
  resumo: "Currículo claro e fácil de ler. Os pontos fortes são os resultados com número e as tecnologias bem citadas. Vale detalhar mais o uso de Node.js e deixar o nível de inglês mais preciso.",
  sugestoes: [
    { gravidade: "media", titulo: "Mostre onde usou Node.js", detalhe: "Node.js aparece só nas habilidades. Se você criou alguma API ou script, cite numa experiência." },
    { gravidade: "media", titulo: "Comece cada item com um verbo", detalhe: "\"Participei das cerimônias\" diz pouco. Prefira o que você entregou: \"Apresentei as entregas da sprint…\"." },
    { gravidade: "baixa", titulo: "Inclua um projeto pessoal com link", detalhe: "Para vagas júnior, um projeto publicado (GitHub ou site) pesa bastante." },
    { gravidade: "baixa", titulo: "Detalhe o inglês", detalhe: "Diga se lê documentação, escreve e participa de reuniões em inglês." },
  ],
  palavras_chave: ["React", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind", "Node.js", "Git", "Vitest", "Figma", "APIs REST", "Scrum", "SEO"],
  versao_corrigida: {
    nome: "Lucas Moreira",
    titulo: "Desenvolvedor Front-end Júnior",
    contato: ["lucas.exemplo@email.com", "(62) 99999-0000", "linkedin.com/in/lucas-exemplo", "Goiânia - GO"],
    resumo: "Desenvolvedor front-end com 1 ano e meio de experiência em React e TypeScript. Foco em interfaces rápidas e acessíveis, testes automatizados e trabalho próximo de produto.",
    experiencias: [
      {
        cargo: "Desenvolvedor Front-end Júnior",
        empresa: "Loja Fictícia Ltda",
        periodo: "03/2025 – atual",
        itens: [
          "Desenvolvi o novo checkout em React e TypeScript, reduzindo o tempo de carregamento em 35%.",
          "Integrei APIs REST e criei testes com Vitest para os componentes principais.",
          "Participei das revisões de código no GitHub e do planejamento das sprints (Scrum).",
        ],
      },
      {
        cargo: "Estagiário de Desenvolvimento",
        empresa: "Agência Exemplo",
        periodo: "06/2024 – 02/2025",
        itens: [
          "Desenvolvi landing pages em HTML, CSS e JavaScript para clientes do varejo.",
          "Otimizei páginas para SEO e para celular.",
        ],
      },
    ],
    formacao: [{ curso: "Análise e Desenvolvimento de Sistemas", instituicao: "Faculdade Exemplo", periodo: "2023 – 2025" }],
    habilidades: ["React", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind", "Node.js", "Git", "Vitest", "Figma"],
    idiomas: ["Inglês intermediário (leitura técnica)"],
    outros: [],
  },
};

function vaga(id: string, titulo: string, empresa: string, local: string, modalidade: Vaga["modalidade"], dias: number, descricao: string): Vaga {
  return { id: `demo-${id}`, titulo, empresa, local, modalidade, link: "https://exemplo.com/vaga-ficticia", fonte: "Exemplo", publicada_em: diasAtras(dias), descricao };
}

export const VAGAS_DEMO: Vaga[] = [
  vaga("1", "Desenvolvedor Front-end Júnior", "Nuvem Azul Pagamentos", "Goiânia - GO", "hibrido", 1,
    "Sobre a vaga\nVamos construir o painel dos lojistas.\n\nRequisitos\n• React e TypeScript\n• HTML e CSS\n• Git\n• Testes automatizados (Jest ou Vitest)\n\nDiferenciais\n• Next.js\n• Figma\n• Inglês para leitura"),
  vaga("2", "Desenvolvedora React Pleno", "Trilha Logística", "Remoto - Brasil", "remoto", 2,
    "Requisitos\n• 3 anos com React e TypeScript\n• Consumo de APIs REST e GraphQL\n• Testes com Cypress ou Playwright\n• CI/CD com GitHub Actions\n\nDiferenciais\n• Node.js\n• AWS"),
  vaga("3", "Front-end Developer (Junior)", "Pixel Norte Studio", "Remote - LATAM", "remoto", 3,
    "What you'll do\nBuild web apps with React, TypeScript and Tailwind.\n\nRequirements\n• React\n• TypeScript\n• Tailwind\n• Git\n• English (intermediate)\n\nNice to have\n• Figma\n• Vitest"),
  vaga("4", "Estágio em Desenvolvimento Web", "Cooperativa Cerrado", "Goiânia - GO", "presencial", 5,
    "Atividades\n• Manutenção de sites em HTML, CSS e JavaScript\n• Ajustes de SEO\n\nRequisitos\n• Cursando ADS, Sistemas ou Ciência da Computação\n• Noções de Git"),
  vaga("5", "Desenvolvedor Full Stack Júnior", "Saúde Mais Digital", "Brasília - DF", "hibrido", 6,
    "Requisitos\n• Node.js e Express\n• React\n• PostgreSQL\n• Docker\n• APIs REST\n\nDiferenciais\n• Supabase ou Firebase\n• Scrum"),
  vaga("6", "Desenvolvedor Back-end Node.js", "Vale Dados", "Remoto - Brasil", "remoto", 8,
    "Requisitos\n• Node.js e NestJS\n• PostgreSQL e Redis\n• Docker e Kubernetes\n• Kafka\n• Testes automatizados"),
  vaga("7", "Desenvolvedor Mobile React Native", "App do Bairro", "São Paulo - SP", "hibrido", 10,
    "Requisitos\n• React Native\n• TypeScript\n• Consumo de APIs REST\n• Git\n\nDiferenciais\n• Firebase\n• Publicação nas lojas"),
  vaga("8", "Analista de Dados Júnior", "Mercado Central Atacado", "Goiânia - GO", "presencial", 12,
    "Requisitos\n• SQL\n• Power BI\n• Excel avançado\n\nDiferenciais\n• Python e Pandas"),
  vaga("9", "Desenvolvedor Front-end Sênior", "Fintech Horizonte", "Remoto - Brasil", "remoto", 15,
    "Requisitos\n• 6+ anos com React e TypeScript\n• Next.js\n• Arquitetura de front-end e microsserviços\n• Testes automatizados\n• Inglês fluente"),
];

function candidatura(id: string, v: Vaga, etapa: Candidatura["etapa"], extra: Partial<Candidatura> = {}): Candidatura {
  const c = compatibilidade(`${v.titulo}\n${v.descricao}`, CURRICULO_DEMO);
  return {
    id: `demo-c${id}`, titulo: v.titulo, empresa: v.empresa, local: v.local, link: v.link, fonte: v.fonte,
    descricao: v.descricao, compatibilidade: c.nota, analise: null, carta: null, etapa, concluida: false,
    nota: null, lembrete_em: null, enviada_em: null, criado_em: diasAtras(Number(id)), ...extra,
  };
}

type Estado = { nome: string; busca: Busca; curriculo: Curriculo | null; candidaturas: Candidatura[] };

function estadoInicial(): Estado {
  return {
    nome: "Visitante",
    busca: { termos: ["Desenvolvedor Front-end", "React"], filtros: { ...FILTROS_PADRAO }, ultima_visita: diasAtras(4) },
    curriculo: {
      arquivo_nome: "curriculo-lucas-exemplo.pdf",
      texto_extraido: CURRICULO_DEMO,
      enviado_em: diasAtras(2),
      analise: {
        ats: checarATS({ texto: CURRICULO_DEMO, paginas: 1, colunas: false, simbolos: 0 }),
        ia: ANALISE_DEMO,
        ia_em: diasAtras(2),
      },
    },
    candidaturas: [
      candidatura("1", VAGAS_DEMO[2], "salva"),
      candidatura("2", VAGAS_DEMO[4], "salva", { lembrete_em: dataDaqui(0), nota: "Pedir indicação ao Pedro (fictício)." }),
      candidatura("3", VAGAS_DEMO[0], "enviada", { enviada_em: dataDaqui(-3) }),
      candidatura("4", VAGAS_DEMO[6], "entrevista", { nota: "Entrevista técnica na quinta às 14h.", enviada_em: dataDaqui(-9) }),
      candidatura("5", VAGAS_DEMO[3], "retorno", { nota: "Pediram portfólio.", enviada_em: dataDaqui(-12) }),
      candidatura("6", VAGAS_DEMO[7], "retorno", { concluida: true, nota: "Não seguiu: vaga focada em dados." }),
    ],
  };
}

function carregar(): Estado {
  try {
    const salvo = sessionStorage.getItem(CHAVE);
    if (salvo) return JSON.parse(salvo);
  } catch { /* sem armazenamento: começa do zero */ }
  return estadoInicial();
}

export function limparDemo() {
  try { sessionStorage.removeItem(CHAVE); } catch { /* nada */ }
}

const SEM_IA = "Na demonstração a IA só trabalha com o currículo e as vagas de exemplo. Crie uma conta para usar com os seus dados.";

export function criarRepositorioDemo(aoSair: () => void): Repositorio {
  let estado = carregar();
  const salvar = () => {
    try { sessionStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* só memória */ }
  };
  const ehExemplo = (texto: string) => texto.trim() === CURRICULO_DEMO.trim();
  const vagaDeExemplo = (titulo: string) => VAGAS_DEMO.some((v) => v.titulo === titulo);

  return {
    demo: true,
    email: "visitante@demonstracao",
    nome: async () => estado.nome,
    async salvarNome(nome) { estado.nome = nome.trim().slice(0, 120); salvar(); },
    busca: async () => structuredClone(estado.busca),
    async salvarBusca(b) { estado.busca = { ...estado.busca, ...b }; salvar(); },
    curriculo: async () => structuredClone(estado.curriculo),
    async enviarCurriculo(arquivo, texto, ats) {
      estado.curriculo = { arquivo_nome: arquivo.name, texto_extraido: texto, enviado_em: new Date().toISOString(), analise: { ats } };
      salvar();
      return structuredClone(estado.curriculo);
    },
    async salvarAnaliseIA(ia) {
      if (estado.curriculo?.analise) { estado.curriculo.analise = { ...estado.curriculo.analise, ia, ia_em: new Date().toISOString() }; salvar(); }
    },
    linkPdfOriginal: async () => null,
    async analisarCurriculo(texto) {
      await esperar(900);
      if (!ehExemplo(texto)) throw new ErroAmigavel(SEM_IA);
      return structuredClone(ANALISE_DEMO);
    },
    async compararVaga(curriculo, v) {
      await esperar(900);
      if (!ehExemplo(curriculo) || !vagaDeExemplo(v.titulo)) throw new ErroAmigavel(SEM_IA);
      const c = compatibilidade(`${v.titulo}\n${v.descricao}`, curriculo);
      const metade = Math.ceil((c.tem.length + c.falta.length) / 2);
      const todos = [...c.tem.map((r) => ({ requisito: r, tem: true, evidencia: "Aparece no currículo" })), ...c.falta.map((r) => ({ requisito: r, tem: false, evidencia: "" }))];
      return {
        nota: c.nota ?? 50,
        resumo: c.falta.length
          ? `Boa parte dos requisitos aparece no currículo. Faltam: ${c.falta.join(", ")}.`
          : "O currículo cobre os requisitos técnicos citados na vaga.",
        obrigatorios: todos.slice(0, metade),
        desejaveis: todos.slice(metade),
        sugestoes: ["Cite o resultado do checkout (35% mais rápido) logo no resumo.", "Deixe claro em quais projetos usou cada tecnologia pedida."],
        palavras_faltando: c.falta,
      };
    },
    async carta(curriculo, v) {
      await esperar(900);
      if (!ehExemplo(curriculo) || !vagaDeExemplo(v.titulo)) throw new ErroAmigavel(SEM_IA);
      return `Olá, equipe da ${v.empresa}.\n\nVi a vaga de ${v.titulo} e me identifiquei com o trabalho. Há um ano e meio desenvolvo telas em React e TypeScript; na Loja Fictícia criei o novo checkout, que ficou 35% mais rápido, e escrevi os testes dos componentes principais com Vitest.\n\nGosto de interfaces rápidas e acessíveis e de trabalhar perto de produto, o que combina com o que vocês descrevem.\n\nFico à disposição para conversar.\nLucas Moreira (pessoa fictícia)`;
    },
    async buscarVagas(termos) {
      await esperar(500);
      const palavras = termos.map((t) => normalizar(t).split(/\s+/).filter((p) => p.length > 2 && !["desenvolvedor", "desenvolvedora"].includes(p)));
      const vagas = VAGAS_DEMO.filter((v) => {
        const t = normalizar(`${v.titulo} ${v.descricao}`).replace(/-/g, "");
        return palavras.some((ps) => ps.length ? ps.every((p) => t.includes(p.replace(/-/g, ""))) : /desenvolv|developer/.test(t));
      });
      return { vagas, avisos: [] };
    },
    async lerLink() {
      await esperar(400);
      throw new ErroAmigavel('Na demonstração, ler links fica desligado. Use "Colar texto" com uma vaga de exemplo ou crie uma conta.');
    },
    candidaturas: async () => structuredClone(estado.candidaturas),
    async criarCandidatura(n) {
      const nova: Candidatura = {
        id: `demo-c${Date.now()}`, compatibilidade: null, analise: null, carta: null, etapa: "salva", concluida: false,
        nota: null, lembrete_em: null, enviada_em: null, criado_em: new Date().toISOString(), ...n, link: n.link ?? null, descricao: n.descricao ?? null,
      };
      estado.candidaturas.unshift(nova);
      salvar();
      return structuredClone(nova);
    },
    async atualizarCandidatura(id, campos) {
      estado.candidaturas = estado.candidaturas.map((c) => (c.id === id ? { ...c, ...campos, id } : c));
      salvar();
    },
    async excluirCandidatura(id) {
      estado.candidaturas = estado.candidaturas.filter((c) => c.id !== id);
      salvar();
    },
    exportar: async () => ({ exportado_em: new Date().toISOString(), observacao: "Dados fictícios da demonstração.", ...structuredClone(estado) }),
    async excluirConta() { estado = estadoInicial(); limparDemo(); aoSair(); },
    async sair() { limparDemo(); aoSair(); },
  };
}
