// Leitura do PDF no navegador com pdf.js: o texto sai na ordem em que um ATS costuma ler (linha a linha).
import type { LeituraPdf } from "./ats";

type Item = { str: string; x: number; y: number; largura: number };

export async function lerPdf(arquivo: File): Promise<LeituraPdf> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const doc = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise;
  const linhasTexto: string[] = [];
  let linhasTotais = 0;
  let linhasLadoALado = 0;
  let simbolos = 0;

  for (let p = 1; p <= doc.numPages; p++) {
    const pagina = await doc.getPage(p);
    const largura = pagina.getViewport({ scale: 1 }).width;
    const conteudo = await pagina.getTextContent();
    const itens: Item[] = [];
    for (const it of conteudo.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      itens.push({ str: it.str, x: it.transform[4], y: it.transform[5], largura: it.width });
    }
    // Agrupa por altura (y), de cima para baixo, e da esquerda para a direita
    itens.sort((a, b) => b.y - a.y || a.x - b.x);
    const linhas: Item[][] = [];
    for (const it of itens) {
      const ultima = linhas[linhas.length - 1];
      if (ultima && Math.abs(ultima[0].y - it.y) < 3) ultima.push(it);
      else linhas.push([it]);
    }
    for (const linha of linhas) {
      linha.sort((a, b) => a.x - b.x);
      let texto = "";
      let ladoALado = false;
      for (let i = 0; i < linha.length; i++) {
        const atual = linha[i];
        if (i > 0) {
          const anterior = linha[i - 1];
          const espaco = atual.x - (anterior.x + anterior.largura);
          if (espaco > largura * 0.12) ladoALado = true;
          texto += espaco > 1.5 && !texto.endsWith(" ") && !atual.str.startsWith(" ") ? " " : "";
        }
        texto += atual.str;
      }
      linhasTotais++;
      if (ladoALado) linhasLadoALado++;
      linhasTexto.push(texto.replace(/\s+/g, " ").trim());
    }
    linhasTexto.push("");
  }

  const texto = linhasTexto.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  for (const c of texto) {
    const cp = c.codePointAt(0)!;
    if ((cp >= 0xe000 && cp <= 0xf8ff) || cp === 0xfffd || /\p{So}/u.test(c)) simbolos++;
  }
  return {
    texto: texto.slice(0, 60000),
    paginas: doc.numPages,
    colunas: linhasTotais >= 12 && linhasLadoALado / linhasTotais > 0.25,
    simbolos,
  };
}
