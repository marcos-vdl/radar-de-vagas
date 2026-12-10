import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

const PDF_EXEMPLO = fileURLToPath(new URL("./curriculo-exemplo.pdf", import.meta.url));

async function entrarNaDemo(page: Page) {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto("./");
  await page.getByRole("button", { name: "Ver demonstração" }).click();
  await expect(page.locator("article.vaga").first()).toBeVisible();
  return erros;
}

test("vagas: busca, filtro e análise de uma vaga", async ({ page }) => {
  const erros = await entrarNaDemo(page);
  const total = await page.locator("article.vaga").count();
  expect(total).toBeGreaterThan(3);

  const abrirFiltros = page.getByRole("button", { name: /^Filtros/ }); // só aparece no celular
  if (await abrirFiltros.isVisible()) await abrirFiltros.click();
  await page.getByRole("button", { name: "Remoto", exact: true }).click();
  await expect.poll(() => page.locator("article.vaga").count()).toBeLessThan(total);

  await page.locator("article.vaga").first().getByRole("button", { name: "Ver análise" }).click();
  await page.getByRole("button", { name: "Analisar com IA" }).click();
  await expect(page.getByText("Análise da IA")).toBeVisible();
  await page.getByRole("button", { name: "Gerar carta" }).click();
  await expect(page.getByRole("button", { name: "Copiar" })).toBeVisible();
  expect(erros).toEqual([]);
});

test("currículo: lê o PDF, aponta problemas e baixa a versão corrigida", async ({ page }) => {
  const erros = await entrarNaDemo(page);
  await page.getByRole("link", { name: "Meu currículo" }).click();
  await expect(page.getByText("Boa leitura")).toBeVisible();

  await page.getByRole("tab", { name: "Versão corrigida" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar PDF corrigido" }).click();
  expect((await download).suggestedFilename()).toBe("lucas-moreira-corrigido.pdf");

  await page.getByRole("tab", { name: "Análise" }).click();
  await page.locator("input[type=file]").setInputFiles(PDF_EXEMPLO);
  await expect(page.getByText("Currículo lido")).toBeVisible();
  await expect(page.getByText("Texto em colunas ou tabelas")).toBeVisible();
  expect(erros).toEqual([]);
});

test("candidaturas: mover, concluir e criar", async ({ page }) => {
  const erros = await entrarNaDemo(page);
  await page.getByRole("link", { name: "Candidaturas" }).click();
  const salvas = page.locator("section.coluna[aria-label=Salvas] article.cand");
  await expect(salvas.first()).toBeVisible(); // espera o quadro carregar antes de contar
  const antes = await salvas.count();
  await salvas.first().getByRole("button", { name: "Mover para Enviadas" }).click();
  await expect(salvas).toHaveCount(antes - 1);

  const entrevista = page.locator("section.coluna[aria-label=Entrevista] article.cand").first();
  await entrevista.getByRole("button", { name: "Concluir" }).click();
  await page.getByRole("tab", { name: /Concluídas/ }).click();
  await expect(page.locator(".concluidas article.cand")).toHaveCount(2);

  await page.getByRole("tab", { name: /Em andamento/ }).click();
  await page.getByRole("button", { name: "Nova candidatura" }).click();
  await page.getByLabel("Cargo").fill("Vaga criada no teste");
  await page.getByRole("button", { name: "Adicionar em Salvas" }).click();
  await expect(page.getByRole("heading", { name: "Vaga criada no teste" })).toBeVisible();
  expect(erros).toEqual([]);
});

test("conta: exporta os dados e sai da demonstração", async ({ page }) => {
  await entrarNaDemo(page);
  await page.getByRole("link", { name: "Minha conta" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar meus dados" }).click();
  expect((await download).suggestedFilename()).toMatch(/^radar-de-vagas-meus-dados-.*\.json$/);
  await page.getByRole("button", { name: "Sair da demonstração" }).click();
  await expect(page.getByRole("heading", { name: "Site em configuração" })).toBeVisible();
});

test("sem rolagem lateral em nenhuma tela", async ({ page }) => {
  await entrarNaDemo(page);
  for (const rota of ["#/", "#/curriculo", "#/candidaturas", "#/analisar", "#/conta", "#/privacidade"]) {
    await page.goto(`./${rota}`);
    await page.waitForTimeout(300);
    const [largura, tela] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(largura, rota).toBeLessThanOrEqual(tela);
  }
});
