# Radar de Vagas

Encontre vagas da sua área, veja a sua compatibilidade com cada uma, descubra se o seu currículo é bem lido por sistemas de recrutamento (ATS) e acompanhe todas as candidaturas num lugar só.

**Site:** https://marcos-vdl.github.io/radar-de-vagas/ · na tela de entrada, **"Ver demonstração"** abre tudo com dados fictícios, sem cadastro.

![Demonstração do Radar de Vagas: lista de vagas com compatibilidade, análise de uma vaga, currículo e quadro de candidaturas](docs/demo.gif)

## O que ele faz

- **Vagas certas, não todas:** a pessoa escolhe até 4 buscas (ex.: "Desenvolvedor React") e filtra por modalidade, nível, cidade, data e compatibilidade mínima. Só aparecem vagas com aquelas palavras no cargo, vindas de APIs públicas oficiais (Greenhouse, Lever, Ashby e Remotive). Vagas publicadas desde a última visita ganham o selo "Nova".
- **Compatibilidade com cada vaga:** um anel mostra na hora quantas habilidades da vaga aparecem no currículo. Ao abrir a vaga, a IA lê os requisitos com calma: o que a pessoa tem, o que falta, o que ela tem mas não escreveu e as palavras-chave que faltam. Também gera uma carta de apresentação curta, só com fatos do currículo.
- **Vaga de qualquer site:** para LinkedIn, Gupy e afins, a pessoa cola o texto. Links de páginas de carreira são lidos pelo servidor (inclusive o JobPosting do schema.org).
- **Currículo lido como um ATS lê:** o PDF é lido no navegador com pdf.js, linha a linha. Uma checagem determinística dá a nota de legibilidade e explica cada ponto perdido (texto em imagem, colunas, ícones, seções e contato faltando). A IA sugere melhorias e monta uma versão corrigida em uma coluna, com "antes e depois" e download em PDF.
- **Quadro de candidaturas:** Salvas, Enviadas, Entrevista e Retorno. Arrastar entre colunas, concluir, menu de mais opções, anotações, lembretes e a carta guardada junto.
- **Dados da pessoa:** exportar tudo em JSON e excluir a conta de verdade (login, PDF e dados), com aviso de privacidade em linguagem simples.

## Como foi pensado

| Decisão | Motivo |
| --- | --- |
| Site estático no GitHub Pages | Leve, sem servidor para manter, publica sozinho a cada push. |
| Supabase (Auth, PostgreSQL, Storage, Edge Functions) | Cadastro pronto e banco com regras de acesso por usuário, sem backend próprio. |
| Row Level Security em todas as tabelas | Cada pessoa só lê e altera os próprios dados, garantido pelo banco e não só pela tela. Tabelas internas (cache, cota da IA) nem aparecem para o navegador. |
| Camada de dados com duas implementações | As telas falam com uma interface só: a real usa o Supabase e a de demonstração usa dados fictícios na memória. Por isso o modo demonstração não precisa de conta. |
| Compatibilidade em dois níveis | Na lista, um cálculo local instantâneo e gratuito; a IA só roda quando a pessoa abre uma vaga. Economiza a cota gratuita e deixa a lista rápida. |
| Nota ATS sem IA | O mesmo PDF sempre recebe a mesma nota, e cada ponto perdido tem um motivo. A IA entra só nas sugestões e na versão corrigida. |
| Chaves secretas só nas Edge Functions | A chave do Gemini nunca chega ao navegador nem ao repositório. |
| Cota diária por pessoa | Função no banco que soma e bloqueia de forma atômica, para ninguém esgotar a IA gratuita. |
| Respostas da IA validadas | Saída em JSON com esquema; se vier fora do formato, a função responde erro em vez de mostrar coisa inventada. |
| Só fontes que permitem acesso automático | Sem robôs em sites cujos termos proíbem (LinkedIn, Indeed, Gupy). Links são conferidos a cada redirecionamento para não abrir endereços internos. |
| A IA não inventa experiência | Ela só reorganiza e aponta o que já existe no currículo. A pessoa sempre envia a candidatura por conta própria. |
| Cache de 12 horas por fonte | Respeita as APIs públicas e deixa a busca rápida. |

## Arquitetura

```
Navegador (React + TypeScript, GitHub Pages)
   │  pdf.js lê o PDF aqui; dados da própria pessoa protegidos por RLS
   ▼
Supabase ── Auth ............ cadastro, login, troca de senha (PKCE)
         ── PostgreSQL ...... perfis, buscas, currículos, candidaturas
         │                    + fontes, cache de vagas e cota da IA (internos)
         ── Storage ......... PDF do currículo, pasta privada por usuário
         ── Edge Functions
              ├─ vagas ........ Greenhouse, Lever, Ashby, Remotive e leitura de links
              ├─ ia ........... Gemini: análise do currículo, comparação e carta
              └─ excluir-conta  apaga PDF e usuário (o resto vai em cascata)
```

## Stack

React 19, TypeScript, Vite, React Router, pdf.js, jsPDF, Supabase (PostgreSQL, Auth, Storage, Edge Functions em Deno), Gemini, Vitest, Deno test, Playwright, GitHub Actions e GitHub Pages.

## Qualidade

- **Site:** testes de unidade (checagem ATS, compatibilidade, modo demonstração) com Vitest.
- **Edge Functions:** testes de ponta a ponta das três funções com a rede simulada: login obrigatório, CORS, cota estourada, resposta da IA fora do formato, filtro de vagas fora da área, bloqueio de links e ordem da exclusão.
- **Navegador:** Playwright percorre o modo demonstração no computador e no celular (vagas, análise, currículo, quadro, exportação) e confere que nenhuma tela tem rolagem lateral.
- **Banco:** migrações testadas com cenários de acesso indevido (um usuário tentando ler ou gravar dados de outro, anônimo chamando a cota da IA).
- **Publicação:** o GitHub Actions só publica se todos os testes passarem.

## Etapas

| Etapa | Entrega | Status |
| --- | --- | --- |
| 1 | Cadastro, login, banco com regras de acesso, publicação automática | ✅ |
| 2 | Leitura do currículo como ATS e versão corrigida | ✅ |
| 3 | Busca de vagas, filtros, compatibilidade e "Analisar vaga" | ✅ |
| 4 | Quadro de candidaturas com arrastar, concluir, lembretes e carta | ✅ |
| 5 | Exportar dados, excluir conta e aviso de privacidade | ✅ |
| 6 | Modo demonstração e testes de ponta a ponta | ✅ |

Detalhes técnicos em [`docs/ESTRUTURA.md`](docs/ESTRUTURA.md).

## Autor

Marcos Vinicius Dutra Lima · [Portfólio](https://devmarcosdutra.netlify.app/)

Licença MIT.
