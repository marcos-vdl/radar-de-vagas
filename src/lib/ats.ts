// Checagem de legibilidade por ATS feita no navegador, sem IA.
// É determinística: o mesmo PDF sempre recebe a mesma nota, e cada ponto perdido tem um motivo.
import type { ChecagemATS, Problema } from "./tipos";
import { normalizar } from "./compatibilidade";

export type LeituraPdf = {
  texto: string;
  paginas: number;
  colunas: boolean; // texto lado a lado (duas colunas ou tabela)
  simbolos: number; // ícones e caracteres que o ATS não entende
};

const SECOES: { nome: string; re: RegExp; essencial: boolean }[] = [
  { nome: "Resumo", re: /^(resumo|resumo profissional|perfil|perfil profissional|objetivo|sobre( mim)?|summary|profile)\b/, essencial: false },
  { nome: "Experiência", re: /^(experiencias?( profissionais?)?|historico profissional|experience|work experience)\b/, essencial: true },
  { nome: "Formação", re: /^(formacao( academica)?|escolaridade|educacao|education)\b/, essencial: true },
  { nome: "Habilidades", re: /^(habilidades|competencias|conhecimentos|tecnologias|hard skills|skills|stack)\b/, essencial: true },
  { nome: "Idiomas", re: /^(idiomas|linguas|languages)\b/, essencial: false },
];

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const TELEFONE = /(\+?55\s?)?\(?\d{2}\)?[\s.-]?9?\s?\d{4}[\s.-]?\d{4}/;
const LINKEDIN = /linkedin\.com\/in\/|\blinkedin\b/i;
const ANO = /\b(19[7-9]\d|20[0-4]\d)\b/;

export function checarATS(l: LeituraPdf): ChecagemATS {
  const problemas: Problema[] = [];
  let nota = 100;
  const perde = (pontos: number, p: Problema) => {
    nota -= pontos;
    problemas.push(p);
  };

  const texto = l.texto.trim();
  const palavras = texto ? texto.split(/\s+/).length : 0;
  const linhas = texto.split("\n").map((x) => normalizar(x.trim()).replace(/[:•\-–|]+$/, "").trim());

  const secoes = SECOES.map((s) => ({ nome: s.nome, achou: linhas.some((x) => x.length <= 40 && s.re.test(x)) }));
  const contato = { email: EMAIL.test(texto), telefone: TELEFONE.test(texto), linkedin: LINKEDIN.test(texto) };

  if (texto.length < 300) {
    perde(60, {
      gravidade: "alta",
      titulo: "O ATS quase não encontrou texto",
      detalhe: "O PDF parece ser uma imagem (foto, escaneado ou exportado como figura). Gere o PDF a partir do Word, Google Docs ou Canva com texto selecionável.",
    });
  }
  if (l.colunas) {
    perde(12, {
      gravidade: "media",
      titulo: "Texto em colunas ou tabelas",
      detalhe: "Muitos ATS leem linha a linha e misturam as colunas. Prefira uma coluna só, com as seções uma embaixo da outra.",
    });
  }
  if (!contato.email) perde(15, { gravidade: "alta", titulo: "E-mail não encontrado", detalhe: "Coloque o e-mail em texto no topo, não só como ícone ou link." });
  if (!contato.telefone) perde(8, { gravidade: "media", titulo: "Telefone não encontrado", detalhe: "Inclua o telefone com DDD em texto, ex.: (62) 99999-0000." });
  if (!contato.linkedin) perde(4, { gravidade: "baixa", titulo: "Sem link do LinkedIn", detalhe: "O endereço do LinkedIn (linkedin.com/in/…) ajuda o recrutador a conferir o seu perfil." });

  for (const s of SECOES) {
    if (secoes.find((x) => x.nome === s.nome)?.achou) continue;
    if (s.essencial) {
      perde(10, { gravidade: "alta", titulo: `Seção "${s.nome}" não encontrada`, detalhe: `Use um título simples e reconhecível, como "${s.nome}", numa linha própria.` });
    } else {
      perde(3, { gravidade: "baixa", titulo: `Sem seção "${s.nome}"`, detalhe: s.nome === "Resumo" ? "Duas ou três linhas no topo dizendo quem você é e o que busca ajudam o ATS e o recrutador." : "Informe os idiomas e o nível (ex.: Inglês intermediário)." });
    }
  }

  if (texto.length >= 300 && !ANO.test(texto)) {
    perde(6, { gravidade: "media", titulo: "Sem datas nas experiências", detalhe: "Coloque mês e ano de início e fim (ex.: 03/2023 – atual). O ATS usa isso para calcular o tempo de experiência." });
  }
  if (l.simbolos > 15) {
    perde(8, { gravidade: "media", titulo: "Muitos ícones e símbolos", detalhe: "Ícones viram caracteres estranhos para o ATS. Troque por palavras (\"E-mail:\", \"Telefone:\")." });
  }
  if (l.paginas > 2) {
    perde(6, { gravidade: "baixa", titulo: `Currículo com ${l.paginas} páginas`, detalhe: "Para a maioria das vagas, 1 a 2 páginas bastam. Corte o que não ajuda na vaga que você quer." });
  }
  if (texto.length >= 300 && palavras < 150) {
    perde(10, { gravidade: "media", titulo: "Texto curto demais", detalhe: "Descreva o que você fez em cada experiência, com tecnologias e resultados." });
  } else if (palavras > 1100) {
    perde(5, { gravidade: "baixa", titulo: "Texto longo demais", detalhe: "Acima de ~1.000 palavras o recrutador costuma pular partes. Resuma as experiências mais antigas." });
  }

  const ordem = { alta: 0, media: 1, baixa: 2 };
  problemas.sort((a, b) => ordem[a.gravidade] - ordem[b.gravidade]);
  return { nota: Math.max(0, Math.min(100, nota)), problemas, secoes, contato, palavras, paginas: l.paginas };
}

export function rotuloNota(nota: number): string {
  if (nota >= 85) return "Boa leitura";
  if (nota >= 65) return "Dá para melhorar";
  return "Precisa de ajustes";
}
