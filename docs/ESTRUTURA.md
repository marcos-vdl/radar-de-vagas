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
         ── PostgreSQL (perfis, buscas, curriculos, candidaturas, vagas)
         ── Storage (PDF do currículo, pasta = id do usuário)
         ── Edge Functions
              ├─ vagas      → busca nas APIs públicas (Greenhouse, Lever, Ashby)
              ├─ ia         → Gemini (chave só aqui, nos segredos do Supabase)
              └─ excluir-conta → apaga usuário, dados e PDF de verdade
```

A chave pública do Supabase fica no site (é pública por natureza). O que protege os dados são as regras de acesso do banco. Chaves secretas (Gemini, `service_role`) **nunca** vão para o Git nem para o navegador: ficam só nos segredos das Edge Functions.

## Banco de dados

Arquivo: `supabase/migrations/20261210160000_estrutura_inicial.sql`.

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

Na etapa 3 entra a tabela `vagas` (compartilhada, só leitura para usuários logados), preenchida pela função `vagas`.

## Edge Functions (contratos)

**`vagas`** (etapa 3)

- Entrada: `{ termos: string[], filtros: {...} }`.
- Busca nas listas de empresas configuradas (Greenhouse, Lever, Ashby), filtra pelos termos, junta as repetidas e guarda em `vagas` por 12 h para não repetir chamadas.
- Saída: lista de vagas normalizadas `{ id, titulo, empresa, local, modalidade, link, fonte, publicada_em, descricao }`.

**`ia`** (etapas 2 e 3)

- Exige usuário logado. Limite de 30 chamadas por pessoa por dia e textos de até 30 mil caracteres.
- `acao: "analisar-curriculo"`: devolve problemas de leitura ATS, seções encontradas e a versão corrigida (só formato e ordem, sem inventar).
- `acao: "comparar-vaga"`: devolve nota de 0 a 100, requisitos obrigatórios e desejáveis com tem ou falta, sugestões do tipo "você tem, mas não escreveu" e palavras-chave.
- `acao: "carta"`: carta de apresentação curta a partir do currículo e da vaga.
- Respostas sempre em JSON validado; se o Gemini devolver algo fora do formato, a função responde erro em vez de inventar.

**`excluir-conta`** (etapa 5)

- Apaga o PDF do Storage e o usuário do Auth (o resto vai em cascata). Não existe "exclusão de mentira".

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
| 2 | Meu currículo: envio do PDF, leitura com pdf.js, análise ATS pela IA, versão corrigida em PDF | |
| 3 | Vagas: buscas e filtros, função `vagas`, compatibilidade, "Analisar vaga" (colar texto ou link) | |
| 4 | Candidaturas: quadro, arrastar entre colunas, concluir, notas, lembretes, carta | |
| 5 | Minha conta: exportar dados (JSON), excluir conta de verdade, aviso de privacidade completo | |
| 6 | Modo demonstração para recrutadores, README com GIF, testes de ponta a ponta, post no LinkedIn | |

## Regras do projeto

- Só fontes de vagas que permitem acesso automático (APIs públicas oficiais). Nada de robô em LinkedIn, Indeed ou Gupy.
- A IA nunca inventa experiência; só aponta o que a pessoa já tem e não escreveu.
- A pessoa sempre revisa e envia a candidatura por conta própria.
- Demonstrações e vídeos usam apenas dados fictícios.
- Segredos só nos segredos do Supabase ou do GitHub; nunca no código, em zip ou no chat.
