# Radar de Vagas: estrutura

Documento de referência do projeto. Antes de mexer em algo grande, confira aqui. Se mudar alguma decisão, atualize este arquivo.

## O que é

Um site em que cada pessoa:

1. escolhe até 4 buscas (ex.: "Desenvolvedor Node.js", "Júnior", "Remoto") e alguns filtros;
2. vê vagas de páginas de carreira públicas, com a compatibilidade com o próprio currículo;
3. descobre se o currículo é bem lido por sistemas de recrutamento (ATS) e baixa uma versão corrigida;
4. cola o texto ou o link de qualquer vaga que viu em outro site para analisar;
5. acompanha as candidaturas num quadro (Salvas, Enviadas, Entrevista, Retorno), com a opção de concluir.

Público previsto: até umas 20 pessoas, contando recrutadores que vão testar.

## Decisões

| Decisão | Por quê |
| --- | --- |
| Site estático no **GitHub Pages** | Leve, de graça, publica sozinho a cada `git push`. |
| **Supabase** para login, banco, arquivos e funções | Login pronto, PostgreSQL e regras de acesso por usuário sem precisar de servidor próprio. |
| **React + TypeScript + Vite** | É o que mais aparece nas vagas; o TypeScript evita erro bobo. |
| Roteamento com `#` (`/#/vagas`) | O GitHub Pages não entende rotas de React; o `#` funciona sem truque. |
| Login com **PKCE** | O código dos e-mails volta como `?code=`, sem brigar com o `#`. |
| **Gemini** gratuito para a IA | Regra do projeto: IA grátis até ter receita. |
| Sem LinkedIn, Indeed ou Gupy automáticos | Os termos de uso proíbem robôs. Para essas vagas existe o "Analisar vaga" (colar texto ou link). |
| Sem disparo automático de currículo | Vira spam e queima o nome da pessoa. A pessoa sempre envia por conta própria. |

## Como as partes conversam

```
Navegador (React, GitHub Pages)
   │  login, leitura e gravação dos próprios dados (RLS)
   ▼
Supabase ── Auth (cadastro, login, troca de senha)
         ── PostgreSQL (perfis, buscas, curriculos, candidaturas + fontes, vagas_cache, uso_ia)
         ── Storage (PDF do currículo, pasta = id do usuário)
         ── Edge Functions
              ├─ vagas      → busca nas APIs públicas (Greenhouse, Lever, Ashby)
              ├─ ia         → Gemini (chave só aqui, nos segredos do Supabase)
              └─ excluir-conta → apaga usuário, dados e PDF de verdade
```

A chave pública do Supabase fica no site (é pública por natureza). O que protege os dados são as regras de acesso do banco. Chaves secretas (Gemini, `service_role`) **nunca** vão para o Git nem para o navegador: ficam só nos segredos das Edge Functions.

## Banco de dados

Arquivos: `supabase/migrations/20261210160000_estrutura_inicial.sql` e `20261210200000_vagas_ia_conta.sql`.

| Tabela | Uma linha por | Principais campos |
| --- | --- | --- |
| `perfis` | usuário (criada sozinha no cadastro) | `nome` |
| `buscas` | usuário | `termos` (até 4), `filtros` (json), `ultima_visita` |
| `curriculos` | usuário | `arquivo_caminho`, `texto_extraido`, `analise` (json) |
| `candidaturas` | vaga salva | `titulo`, `empresa`, `link`, `compatibilidade`, `etapa`, `concluida`, `nota`, `lembrete_em`, `carta` |

Regras:

- Toda tabela tem RLS: cada pessoa só lê e altera as próprias linhas.
- Excluir o usuário apaga em cascata perfil, buscas, currículo e candidaturas.
- PDFs no bucket privado `curriculos`, em `<id-do-usuario>/arquivo.pdf`, até 5 MB.
- Função `ping()` liberada para o GitHub Actions manter o projeto ativo.

Tabelas internas (RLS ligado, sem nenhuma permissão para `anon` ou `authenticated`; só as Edge Functions mexem):

| Tabela | Para quê |
| --- | --- |
| `fontes` | Empresas buscadas: `tipo` (greenhouse, lever, ashby), `slug` e `nome`. Para incluir uma empresa: Table Editor > fontes > Insert row. O slug é o nome da empresa no endereço (`boards.greenhouse.io/wildlifestudios` → `wildlifestudios`). |
| `vagas_cache` | Resposta de cada fonte guardada por 12 h. |
| `uso_ia` | Chamadas da IA por pessoa por dia. A função `consumir_cota_ia` soma e bloqueia de forma atômica (devolve -1 no limite). |

## Edge Functions (contratos)

**`vagas`** (etapa 3)

- `acao: "buscar"`, `termos: string[]` (até 4). Lê as empresas de `fontes` (Greenhouse, Lever, Ashby) e a Remotive (busca por palavra), com cache de 12 h. Uma vaga entra se todas as palavras do termo aparecem no cargo (com sinônimos pt/en; tecnologias podem estar na descrição). Junta repetidas e devolve até 150.
- Saída: `{ vagas: [{ id, titulo, empresa, local, modalidade, link, fonte, publicada_em, descricao }], avisos: string[] }`.
- `acao: "ler-link"`, `url`. Greenhouse, Lever e Ashby pela API; outras páginas pelo JobPosting (schema.org) ou pelo texto. Só `https`, sem IP nem nome interno, cada redirecionamento é conferido, até 2 MB. LinkedIn, Indeed, Gupy, Glassdoor, Catho, InfoJobs e Vagas.com são recusados com orientação para colar o texto.
- Os filtros (modalidade, nível, cidade, data, compatibilidade mínima) são aplicados no navegador, para responder na hora.

**`ia`** (etapas 2 e 3)

- Exige usuário logado. Limite de 30 chamadas por pessoa por dia (`IA_LIMITE_DIA`) e textos de até 30 mil caracteres. Modelo em `GEMINI_MODELO` (padrão `gemini-3.5-flash`).
- `acao: "analisar-curriculo"`: devolve problemas de leitura ATS, seções encontradas e a versão corrigida (só formato e ordem, sem inventar).
- `acao: "comparar-vaga"`: devolve nota de 0 a 100, requisitos obrigatórios e desejáveis com tem ou falta, sugestões do tipo "você tem, mas não escreveu" e palavras-chave.
- `acao: "carta"`: carta de apresentação curta a partir do currículo e da vaga.
- Respostas sempre em JSON validado; se o Gemini devolver algo fora do formato, a função responde erro em vez de inventar.

**`excluir-conta`** (etapa 5)

- Apaga o PDF do Storage e o usuário do Auth (o resto vai em cascata). Não existe "exclusão de mentira".

## Compatibilidade e nota ATS

- **Lista de vagas:** cálculo local (`src/lib/compatibilidade.ts`). Um dicionário de ~65 habilidades reconhece grafias diferentes (ReactJS, Node, TS…). Nota = habilidades da vaga que estão no currículo ÷ habilidades da vaga. Com menos de 2 habilidades reconhecidas, mostra "—" em vez de inventar.
- **Nota ATS:** checagem determinística (`src/lib/ats.ts`) sobre o texto que o pdf.js extrai: texto em imagem, colunas, contato, seções, datas, ícones, páginas e tamanho. Cada ponto perdido vira um item explicado.

## Modo demonstração

`src/lib/demo.ts` implementa a mesma interface de `src/lib/repositorio.ts` com dados fictícios guardados só na aba (sessionStorage). A IA responde com exemplos prontos ou com o cálculo local; com dados que não são de exemplo, ela avisa que é preciso criar conta. Nada é enviado para fora do navegador.

## Testes

| Comando | O que cobre |
| --- | --- |
| `npm test` | Vitest: erros e senha, checagem ATS, compatibilidade, modo demonstração. |
| `npm run test:funcoes` | Deno: lógica da busca e validação da IA + as três Edge Functions de ponta a ponta com a rede simulada. |
| `npm run e2e` | Playwright no modo demonstração, computador e celular. |

## Telas

Prévia aprovada no canvas "Radar de Vagas: prévia das telas".

1. **Vagas** (`/#/`): caixa "O que você procura" (até 4) + filtros + lista com anel de compatibilidade + botão "Analisar vaga".
2. **Meu currículo** (`/#/curriculo`): envio do PDF, nota de legibilidade, o que o ATS enxerga, versão corrigida para baixar.
3. **Compatibilidade com uma vaga**: requisitos, sugestões, palavras-chave e carta.
4. **Candidaturas** (`/#/candidaturas`): quadro com abas Em andamento e Concluídas; cada cartão com Concluir e Mais opções.
5. **Minha conta** (`/#/conta`): nome, sair, exportar dados e excluir conta.

## Etapas

| Etapa | Entrega | Status |
| --- | --- | --- |
| 1 | Projeto base, cadastro, login, troca de senha, banco com RLS, publicação no GitHub Pages, ping | **feita** |
| 2 | Meu currículo: envio do PDF, leitura com pdf.js, análise ATS, sugestões da IA, versão corrigida em PDF | **feita** |
| 3 | Vagas: buscas e filtros, função `vagas`, compatibilidade, "Analisar vaga" (colar texto ou link) | **feita** |
| 4 | Candidaturas: quadro, arrastar entre colunas, concluir, notas, lembretes, carta | **feita** |
| 5 | Minha conta: exportar dados (JSON), excluir conta de verdade, aviso de privacidade completo | **feita** |
| 6 | Modo demonstração para recrutadores, README com GIF, testes de ponta a ponta | **feita** (post no LinkedIn fica com o Marcos) |

## Regras do projeto

- Só fontes de vagas que permitem acesso automático (APIs públicas oficiais). Nada de robô em LinkedIn, Indeed ou Gupy.
- A IA nunca inventa experiência; só aponta o que a pessoa já tem e não escreveu.
- A pessoa sempre revisa e envia a candidatura por conta própria.
- Demonstrações e vídeos usam apenas dados fictícios.
- Segredos só nos segredos do Supabase ou do GitHub; nunca no código, em zip ou no chat.
