import { describe, expect, it } from "vitest";
import { traduzirErro, validarEmail, validarSenha } from "./erros";

describe("traduzirErro", () => {
  it("traduz login errado", () => {
    expect(traduzirErro("Invalid login credentials")).toBe("E-mail ou senha incorretos.");
  });
  it("traduz e-mail não confirmado", () => {
    expect(traduzirErro("Email not confirmed")).toMatch(/Confirme seu e-mail/);
  });
  it("traduz conta existente", () => {
    expect(traduzirErro("User already registered")).toMatch(/Já existe uma conta/);
  });
  it("traduz limite de tentativas", () => {
    expect(traduzirErro("For security purposes, you can only request this after 30 seconds.")).toMatch(/Muitas tentativas/);
  });
  it("tem mensagem genérica para o resto", () => {
    expect(traduzirErro("qualquer outra coisa")).toBe("Algo deu errado. Tente de novo.");
    expect(traduzirErro(undefined)).toBe("Algo deu errado. Tente de novo.");
  });
});

describe("validarSenha", () => {
  it("recusa senha curta", () => expect(validarSenha("ab1")).toMatch(/8 caracteres/));
  it("recusa só letras ou só números", () => {
    expect(validarSenha("abcdefgh")).toMatch(/letras e números/);
    expect(validarSenha("12345678")).toMatch(/letras e números/);
  });
  it("aceita senha boa", () => expect(validarSenha("radar2026")).toBeNull());
});

describe("validarEmail", () => {
  it("aceita e-mail comum", () => expect(validarEmail("pessoa@exemplo.com")).toBe(true));
  it("recusa sem domínio", () => expect(validarEmail("pessoa@")).toBe(false));
  it("ignora espaços nas pontas", () => expect(validarEmail("  pessoa@exemplo.com.br ")).toBe(true));
});
