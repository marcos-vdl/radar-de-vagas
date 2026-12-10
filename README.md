# Radar de Vagas

Encontre vagas da sua área, veja a sua compatibilidade com cada uma, descubra se o seu currículo é bem lido por sistemas de recrutamento (ATS) e acompanhe todas as candidaturas num lugar só.

**Site:** https://marcos-vdl.github.io/radar-de-vagas/

## O que ele faz

- **Vagas certas, não todas:** a pessoa escolhe até 4 buscas (ex.: "Desenvolvedor Node.js", "Júnior", "Remoto") e filtros. O sistema só busca vagas com essas palavras, em páginas de carreira públicas.
- **Compatibilidade com cada vaga:** compara a vaga com o currículo e mostra o que a pessoa tem, o que falta e o que ela tem mas não escreveu.
- **Currículo lido como um ATS lê:** extrai o texto do PDF do mesmo jeito que os sistemas de recrutamento, aponta o que atrapalha a leitura e gera uma versão corrigida.
- **Quadro de candidaturas:** Salvas, Enviadas, Entrevista e Retorno, com lembretes e a opção de concluir.

## Como foi pensado

| Decisão | Motivo |
| --- | --- |
| Site estático no GitHub Pages | Leve, sem servidor para manter, publica sozinho a cada push. |
| Supabase (Auth, PostgreSQL, Storage, Edge Functions) | Cadastro pronto e banco com regras de acesso por usuário, sem backend próprio. |
| Row Level Security em todas as tabelas | Cada pessoa só lê e altera os próprios dados, garantido pelo banco e não só pela tela. |
| Login com PKCE e rotas com `#` | Funciona no GitHub Pages sem truques de servidor. |
| Chaves secretas só nas Edge Functions | A chave da IA nunca chega ao navegador nem ao repositório. |
| Só fontes que permitem acesso automático | Sem robôs em sites cujos termos proíbem (LinkedIn, Indeed). Para essas vagas, a pessoa cola o texto ou o link. |
| A IA não inventa experiência | Ela só aponta o que já existe nos projetos da pessoa. |
| Exclusão de conta de verdade | Apagar a conta remove perfil, buscas, currículo e candidaturas em cascata (LGPD). |

## Arquitetura

```
Navegador (React + TypeScript, GitHub Pages)
   │  login e dados da própria pessoa (protegidos por RLS)
   ▼
Supabase ── Auth ............ cadastro, login, troca de senha
         ── PostgreSQL ...... perfis, buscas, currículos, candidaturas
         ── Storage ......... PDF do currículo, pasta privada por usuário
         ── Edge Functions .. busca de vagas, IA (Gemini), exclusão de conta
```

## Stack

React 19, TypeScript, Vite, React Router, Supabase, PostgreSQL, Gemini, Vitest, GitHub Actions e GitHub Pages.

## Qualidade

- Testes automáticos com Vitest rodando a cada push.
- Migração do banco testada com cenários de acesso indevido (um usuário tentando ler ou gravar dados de outro).
- Publicação automática pelo GitHub Actions, que só publica se os testes passarem.

## Etapas

| Etapa | Entrega | Status |
| --- | --- | --- |
| 1 | Cadastro, login, banco com regras de acesso, publicação automática | ✅ |
| 2 | Leitura do currículo como ATS e versão corrigida | em andamento |
| 3 | Busca de vagas e compatibilidade | |
| 4 | Quadro de candidaturas | |
| 5 | Exportar dados e excluir conta | |
| 6 | Modo demonstração | |

Detalhes técnicos em [`docs/ESTRUTURA.md`](docs/ESTRUTURA.md).

## Autor

Marcos Vinicius Dutra Lima. [Portfólio](https://portifoliodevmarcos.netlify.app/)

Licença MIT.
