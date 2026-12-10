/** Traduz as mensagens do Supabase Auth para algo que a pessoa entende. */
export function traduzirErro(mensagem: string | undefined | null): string {
  const m = (mensagem ?? "").toLowerCase();
  if (!m) return "Algo deu errado. Tente de novo.";
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar. Procure a mensagem na caixa de entrada e no spam.";
  if (m.includes("user already registered") || m.includes("already been registered")) return "Já existe uma conta com esse e-mail. Tente entrar.";
  if (m.includes("password should be at least") || m.includes("weak password")) return "Senha fraca. Use pelo menos 8 caracteres, com letras e números.";
  if (m.includes("rate limit") || m.includes("too many requests") || m.includes("security purposes")) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  if (m.includes("unable to validate email") || m.includes("invalid email")) return "Esse e-mail não parece válido.";
  if (m.includes("same password") || m.includes("different from the old")) return "A nova senha precisa ser diferente da atual.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Sem conexão com o servidor. Confira sua internet.";
  if (m.includes("expired") || (m.includes("invalid") && m.includes("link"))) return "Esse link expirou. Peça um novo.";
  return "Algo deu errado. Tente de novo.";
}

/** Regras de senha mostradas no cadastro. Devolve a mensagem do problema ou null. */
export function validarSenha(senha: string): string | null {
  if (senha.length < 8) return "Use pelo menos 8 caracteres.";
  if (!/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) return "Misture letras e números.";
  return null;
}

export function validarEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
