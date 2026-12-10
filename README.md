# Radar de Vagas

Encontre vagas da sua área em páginas de carreira públicas, veja a sua compatibilidade com cada uma, descubra se o seu currículo é bem lido por sistemas de recrutamento (ATS) e acompanhe todas as candidaturas num lugar só.

**Stack:** React, TypeScript, Vite, Supabase (Auth, PostgreSQL com RLS, Storage e Edge Functions), Gemini, GitHub Pages e GitHub Actions.

A estrutura completa, as decisões e as etapas estão em [`docs/ESTRUTURA.md`](docs/ESTRUTURA.md).

## Rodar no computador

```
npm install
```

```
cp .env.example .env.local
```

Preencha o `.env.local` com a URL e a chave pública do seu projeto Supabase e rode:

```
npm run dev
```

## Testes

```
npm test
```

```
npm run build
```

## Configuração (uma vez só)

### 1. Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) (plano gratuito).
2. Em **SQL Editor**, cole e rode o conteúdo de `supabase/migrations/20261210160000_estrutura_inicial.sql`.
3. Em **Authentication › URL Configuration**:
   - **Site URL:** `https://marcos-vdl.github.io/radar-de-vagas/`
   - **Redirect URLs:** `https://marcos-vdl.github.io/radar-de-vagas/**` e `http://localhost:5173/**`
4. Em **Project Settings › API**, copie a **Project URL** e a **Publishable key**.

### 2. GitHub

1. Em **Settings › Secrets and variables › Actions › Variables**, crie:
   - `VITE_SUPABASE_URL`: a Project URL;
   - `VITE_SUPABASE_CHAVE_PUBLICA`: a Publishable key.
2. Em **Settings › Pages**, em **Source**, escolha **GitHub Actions**.
3. Faça um `git push` na `main`. O site sai em `https://marcos-vdl.github.io/radar-de-vagas/`.

A chave pública pode ficar visível no site; quem protege os dados são as regras de acesso (RLS) do banco. A chave `service_role` e a do Gemini **nunca** entram aqui.

## Publicação automática

- `publicar.yml`: a cada push na `main`, roda os testes, monta o site e publica no GitHub Pages.
- `manter-ativo.yml`: a cada 3 dias consulta o banco, para o Supabase gratuito não pausar o projeto.

## Privacidade

Cada pessoa só acessa os próprios dados. Excluir a conta apaga perfil, buscas, currículo e candidaturas de verdade. Os textos do currículo e das vagas são enviados ao Gemini apenas para gerar as análises.

## Licença

MIT
