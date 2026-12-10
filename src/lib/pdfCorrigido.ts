// Gera o PDF da versão corrigida: uma coluna, fontes padrão e títulos simples (o que o ATS lê melhor).
import type { VersaoCorrigida } from "./tipos";

export async function gerarPdfCorrigido(v: VersaoCorrigida): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const M = 18;
  const LARG = 210 - M * 2;
  let y = M;

  const garantir = (altura: number) => {
    if (y + altura > 297 - M) {
      doc.addPage();
      y = M;
    }
  };
  const escrever = (texto: string, tam = 10.5, estilo: "normal" | "bold" = "normal", recuo = 0, depois = 1.5) => {
    if (!texto.trim()) return;
    doc.setFont("helvetica", estilo);
    doc.setFontSize(tam);
    const linhas = doc.splitTextToSize(texto, LARG - recuo) as string[];
    const alt = tam * 0.42;
    for (const l of linhas) {
      garantir(alt);
      doc.text(l, M + recuo, y);
      y += alt;
    }
    y += depois;
  };
  const secao = (titulo: string) => {
    garantir(14);
    y += 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    doc.text(titulo, M, y);
    y += 1.8;
    doc.setDrawColor(190);
    doc.line(M, y, M + LARG, y);
    y += 5;
  };
  const itens = (lista: string[]) => lista.forEach((i) => escrever(`•  ${i}`, 10.5, "normal", 3, 0.8));

  escrever(v.nome || "Seu nome", 20, "bold", 0, 1);
  escrever(v.titulo, 12, "normal", 0, 1);
  escrever(v.contato.join("  |  "), 10, "normal", 0, 2);

  if (v.resumo) { secao("Resumo"); escrever(v.resumo); }
  if (v.experiencias.length) {
    secao("Experiência");
    for (const e of v.experiencias) {
      garantir(12);
      escrever([e.cargo, e.empresa].filter(Boolean).join(" – "), 11, "bold", 0, 0.6);
      escrever(e.periodo, 10, "normal", 0, 1);
      itens(e.itens);
      y += 2;
    }
  }
  if (v.formacao.length) {
    secao("Formação");
    for (const f of v.formacao) {
      escrever([f.curso, f.instituicao].filter(Boolean).join(" – "), 11, "bold", 0, 0.6);
      escrever(f.periodo, 10, "normal", 0, 2);
    }
  }
  if (v.habilidades.length) { secao("Habilidades"); escrever(v.habilidades.join(", ")); }
  if (v.idiomas.length) { secao("Idiomas"); itens(v.idiomas); }
  for (const o of v.outros) { secao(o.titulo); itens(o.itens); }

  doc.setProperties({ title: `Currículo – ${v.nome}`, creator: "Radar de Vagas" });
  return doc.output("blob");
}

/** A mesma versão em texto puro, para copiar e colar em formulários. */
export function versaoEmTexto(v: VersaoCorrigida): string {
  const b: string[] = [v.nome, v.titulo, v.contato.join(" | "), ""];
  if (v.resumo) b.push("RESUMO", v.resumo, "");
  if (v.experiencias.length) {
    b.push("EXPERIÊNCIA");
    for (const e of v.experiencias) b.push([e.cargo, e.empresa].filter(Boolean).join(" – "), e.periodo, ...e.itens.map((i) => `• ${i}`), "");
  }
  if (v.formacao.length) {
    b.push("FORMAÇÃO");
    for (const f of v.formacao) b.push([f.curso, f.instituicao].filter(Boolean).join(" – ") + (f.periodo ? ` (${f.periodo})` : ""));
    b.push("");
  }
  if (v.habilidades.length) b.push("HABILIDADES", v.habilidades.join(", "), "");
  if (v.idiomas.length) b.push("IDIOMAS", ...v.idiomas, "");
  for (const o of v.outros) b.push(o.titulo.toUpperCase(), ...o.itens.map((i) => `• ${i}`), "");
  return b.filter((x, i, a) => x || a[i - 1]).join("\n").trim();
}

export function baixarArquivo(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
