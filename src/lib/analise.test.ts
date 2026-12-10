import { describe, expect, it } from "vitest";
import { checarATS } from "./ats";
import { compatibilidade, detectarNivel, extrairHabilidades } from "./compatibilidade";
import { CURRICULO_DEMO, VAGAS_DEMO, criarRepositorioDemo } from "./demo";
import { versaoEmTexto } from "./pdfCorrigido";

describe("checagem ATS", () => {
  it("currículo bem estruturado tira nota alta", () => {
    const r = checarATS({ texto: CURRICULO_DEMO, paginas: 1, colunas: false, simbolos: 0 });
    expect(r.nota).toBeGreaterThanOrEqual(90);
    expect(r.secoes.every((s) => s.achou)).toBe(true);
    expect(r.contato).toEqual({ email: true, telefone: true, linkedin: true });
  });

  it("PDF que é imagem perde muito e diz por quê", () => {
    const r = checarATS({ texto: "Currículo", paginas: 1, colunas: false, simbolos: 0 });
    expect(r.nota).toBeLessThan(30);
    expect(r.problemas[0].gravidade).toBe("alta");
    expect(r.problemas.map((p) => p.titulo)).toContain("O ATS quase não encontrou texto");
  });

  it("colunas, ícones e páginas demais viram problemas", () => {
    const r = checarATS({ texto: CURRICULO_DEMO, paginas: 4, colunas: true, simbolos: 30 });
    const titulos = r.problemas.map((p) => p.titulo);
    expect(titulos).toContain("Texto em colunas ou tabelas");
    expect(titulos).toContain("Muitos ícones e símbolos");
    expect(titulos).toContain("Currículo com 4 páginas");
    expect(r.nota).toBeLessThan(80);
  });

  it("a nota nunca fica negativa", () => {
    const r = checarATS({ texto: "", paginas: 9, colunas: true, simbolos: 99 });
    expect(r.nota).toBe(0);
  });
});

describe("compatibilidade", () => {
  it("reconhece habilidades com grafias diferentes", () => {
    expect(extrairHabilidades("Experiência com ReactJS, Node e TS")).toEqual(expect.arrayContaining(["React", "Node.js", "TypeScript"]));
    expect(extrairHabilidades("JavaScript")).not.toContain("Java");
  });

  it("calcula a porcentagem das habilidades pedidas", () => {
    const r = compatibilidade("Requisitos: React, TypeScript, Docker, AWS", "Sei React e TypeScript");
    expect(r.nota).toBe(50);
    expect(r.tem).toEqual(["TypeScript", "React"]);
    expect(r.falta).toEqual(["Docker", "AWS"]);
  });

  it("sem habilidades suficientes na vaga, não inventa nota", () => {
    expect(compatibilidade("Vaga de atendimento ao cliente", CURRICULO_DEMO).nota).toBeNull();
  });

  it("palavras-chave da IA também contam", () => {
    expect(compatibilidade("Docker e Kubernetes", "", ["Docker", "Kubernetes"]).nota).toBe(100);
  });

  it("detecta o nível pelo título", () => {
    expect(detectarNivel("Desenvolvedor Front-end Júnior")).toBe("junior");
    expect(detectarNivel("Senior Software Engineer")).toBe("senior");
    expect(detectarNivel("Estágio em Desenvolvimento Web")).toBe("estagio");
    expect(detectarNivel("Desenvolvedor React")).toBe("indefinido");
  });
});

describe("modo demonstração", () => {
  it("busca filtra as vagas de exemplo pelos termos", async () => {
    const repo = criarRepositorioDemo(() => {});
    const r = await repo.buscarVagas(["Analista de Dados"]);
    expect(r.vagas.map((v) => v.titulo)).toEqual(["Analista de Dados Júnior"]);
  });

  it("a IA de exemplo recusa dados que não são de exemplo", async () => {
    const repo = criarRepositorioDemo(() => {});
    await expect(repo.analisarCurriculo("outro currículo qualquer ".repeat(20))).rejects.toThrow(/demonstração/);
    const c = await repo.compararVaga(CURRICULO_DEMO, VAGAS_DEMO[0]);
    expect(c.nota).toBeGreaterThan(50);
  });

  it("candidaturas: criar, mover e excluir", async () => {
    const repo = criarRepositorioDemo(() => {});
    const nova = await repo.criarCandidatura({ titulo: "Teste", empresa: "X", local: "", link: null, fonte: "manual", descricao: null });
    await repo.atualizarCandidatura(nova.id, { etapa: "entrevista" });
    expect((await repo.candidaturas()).find((c) => c.id === nova.id)?.etapa).toBe("entrevista");
    await repo.excluirCandidatura(nova.id);
    expect((await repo.candidaturas()).some((c) => c.id === nova.id)).toBe(false);
  });

  it("a versão corrigida em texto tem as seções padrão", async () => {
    const cv = await criarRepositorioDemo(() => {}).curriculo();
    const t = versaoEmTexto(cv!.analise!.ia!.versao_corrigida);
    for (const s of ["RESUMO", "EXPERIÊNCIA", "FORMAÇÃO", "HABILIDADES", "IDIOMAS"]) expect(t).toContain(s);
  });
});
