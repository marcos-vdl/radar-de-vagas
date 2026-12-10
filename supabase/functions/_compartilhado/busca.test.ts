import { deepStrictEqual as assertEquals, ok as assert, throws as assertThrows } from "node:assert/strict";
const assertFalse = (v: unknown, msg?: string) => assert(!v, msg);
import {
  classificarLink, deAshby, deGreenhouse, deLever, deRemotive, detectarModalidade, htmlParaTexto,
  lerJsonLd, semRepetidas, type Vaga, vagaCasaTermo,
} from "./busca.ts";
import { validarAnalise, validarCarta, validarComparacao } from "./validar.ts";

const vaga = (titulo: string, descricao = "", modalidade: Vaga["modalidade"] = "indefinido") =>
  ({ titulo, descricao, modalidade, local: "" });

Deno.test("termo casa com sinônimos em inglês", () => {
  assert(vagaCasaTermo(vaga("Senior Software Engineer, Node.js"), "Desenvolvedor Node.js"));
  assert(vagaCasaTermo(vaga("Front-end Developer"), "Desenvolvedor Frontend"));
  assertFalse(vagaCasaTermo(vaga("Pedreiro"), "Desenvolvedor"));
  assertFalse(vagaCasaTermo(vaga("Accounting Manager"), "Desenvolvedor React"));
});

Deno.test("tecnologia pode estar só na descrição; cargo não", () => {
  assert(vagaCasaTermo(vaga("Software Engineer", "We use React and TypeScript"), "React"));
  assertFalse(vagaCasaTermo(vaga("Sales Manager", "Our developers use React"), "Desenvolvedor"));
});

Deno.test("nível e modalidade dentro do termo filtram", () => {
  assert(vagaCasaTermo(vaga("Desenvolvedor React Júnior"), "Desenvolvedor React Júnior"));
  assertFalse(vagaCasaTermo(vaga("Desenvolvedor React Sênior"), "Desenvolvedor React Júnior"));
  assert(vagaCasaTermo(vaga("Python Developer", "", "remoto"), "Python Remoto"));
  assertFalse(vagaCasaTermo(vaga("Python Developer", "", "presencial"), "Python Remoto"));
  assertFalse(vagaCasaTermo(vaga("Python Developer", "", "remoto"), "Remoto"), "termo só com modalidade não traz tudo");
});

Deno.test("html vira texto e decodifica o HTML escapado do Greenhouse", () => {
  const t = htmlParaTexto("&lt;p&gt;Olá &amp;amp; bem-vindo&lt;/p&gt;&lt;ul&gt;&lt;li&gt;React&lt;/li&gt;&lt;/ul&gt;");
  assert(t.includes("Olá & bem-vindo"));
  assert(t.includes("• React"));
  assertFalse(t.includes("<"));
});

Deno.test("modalidade", () => {
  assertEquals(detectarModalidade("São Paulo - Híbrido"), "hibrido");
  assertEquals(detectarModalidade("Remote, Brazil"), "remoto");
  assertEquals(detectarModalidade("São Paulo"), "indefinido");
});

Deno.test("normaliza as fontes", () => {
  const gh = deGreenhouse({ jobs: [{ id: 1, title: "Dev", absolute_url: "https://x.com/1", location: { name: "Remote" }, content: "&lt;p&gt;Texto&lt;/p&gt;", first_published: "2026-12-01T10:00:00Z" }] }, "Empresa");
  assertEquals(gh[0].modalidade, "remoto");
  assertEquals(gh[0].descricao, "Texto");
  const lv = deLever([{ id: "a", text: "Dev", hostedUrl: "https://jobs.lever.co/x/a", workplaceType: "hybrid", createdAt: 1764583200000, descriptionPlain: "Desc", lists: [{ text: "Requisitos", content: "<li>SQL</li>" }] }], "X");
  assertEquals(lv[0].modalidade, "hibrido");
  assert(lv[0].descricao.includes("• SQL"));
  const ab = deAshby({ jobs: [{ id: "z", title: "Dev", jobUrl: "https://jobs.ashbyhq.com/x/z", isRemote: true, descriptionPlain: "D" }, { id: "y", title: "Oculta", jobUrl: "https://a.b/y", isListed: false }] }, "X");
  assertEquals(ab.length, 1);
  const rm = deRemotive({ jobs: [{ id: 9, title: "Dev", url: "javascript:alert(1)" }] });
  assertEquals(rm.length, 0, "link que não é https é descartado");
});

Deno.test("junta repetidas", () => {
  const v = { id: "1", titulo: "Dev React", empresa: "A", local: "", modalidade: "remoto", link: "https://a", fonte: "x", publicada_em: null, descricao: "" } as Vaga;
  assertEquals(semRepetidas([v, { ...v, id: "2", titulo: "dev react " }]).length, 1);
});

Deno.test("classifica links e bloqueia sites que proíbem robôs", () => {
  assertEquals(classificarLink("https://www.linkedin.com/jobs/view/123").tipo, "bloqueado");
  assertEquals(classificarLink("https://empresa.gupy.io/jobs/1").tipo, "bloqueado");
  assertEquals(classificarLink("http://exemplo.com/vaga").tipo, "invalido");
  assertEquals(classificarLink("https://127.0.0.1/admin").tipo, "invalido");
  assertEquals(classificarLink("https://localhost/x").tipo, "invalido");
  assertEquals(classificarLink("https://[::1]/x").tipo, "invalido");
  assertEquals(classificarLink("https://boards.greenhouse.io/wildlifestudios/jobs/123"), { tipo: "greenhouse", slug: "wildlifestudios", id: "123" });
  assertEquals(classificarLink("https://jobs.lever.co/palantir/abc-1"), { tipo: "lever", slug: "palantir", id: "abc-1" });
  assertEquals(classificarLink("https://carreiras.exemplo.com.br/vaga/1").tipo, "pagina");
});

Deno.test("lê JobPosting do schema.org", () => {
  const html = `<script type="application/ld+json">{"@type":"JobPosting","title":"Dev","hiringOrganization":{"name":"ACME"},"jobLocation":{"address":{"addressLocality":"Goiânia","addressRegion":"GO"}},"description":"<p>Requisitos: React</p>"}</script>`;
  const v = lerJsonLd(html)!;
  assertEquals(v.titulo, "Dev");
  assertEquals(v.empresa, "ACME");
  assertEquals(v.local, "Goiânia, GO");
  assertEquals(v.descricao, "Requisitos: React");
});

Deno.test("validação da IA recusa formato errado e limpa o resto", () => {
  assertThrows(() => validarComparacao({ resumo: "x" }));
  assertThrows(() => validarAnalise({ resumo: "x" }));
  assertThrows(() => validarCarta({ carta: "" }));
  const c = validarComparacao({ nota: 140, resumo: "ok", obrigatorios: [{ requisito: "React", tem: "sim", evidencia: "" }], sugestoes: ["a"] });
  assertEquals(c.nota, 100);
  assertEquals(c.obrigatorios[0].tem, false, "só true de verdade conta");
  const a = validarAnalise({ resumo: "r", sugestoes: [{ gravidade: "Média", titulo: "t" }], versao_corrigida: { nome: "Ana", outros: [{ titulo: "", itens: [] }] } });
  assertEquals(a.sugestoes[0].gravidade, "media");
  assertEquals(a.versao_corrigida.outros.length, 0);
});
