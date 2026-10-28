# Desafio técnico DigiOdonto: do briefing à primeira versão

Este desafio simula o dia a dia da vaga: você recebe o material de um PO, transforma em uma especificação técnica e constrói a primeira versão funcionando de um produto novo.

O produto e a rede de clínicas deste desafio são fictícios e existem só para este processo. O código que você escrever é seu; não vamos usá-lo.

Leia tudo antes de começar. São três arquivos curtos.

## Antes de começar

1. Faça o primeiro commit com os arquivos como você recebeu: `git init` (se a pasta não tiver histórico do git), `git add -A` e `git commit -m "enunciado"`.
2. Renomeie este arquivo para `ENUNCIADO.md`, na raiz mesmo. O `README.md` passa a ser o do seu projeto.

## O cenário

A Rede Odonto Aurora tem três unidades e a agenda de avaliação cheia com semanas de antecedência. Mesmo assim, perde vagas todos os dias: quando um paciente desmarca em cima da hora, a recepção não consegue achar a tempo alguém da lista de espera para ocupar o horário.

O PO quer uma ferramenta para a recepção resolver isso. Você é a pessoa que vai tirar o produto do papel.

## O material do PO

| Arquivo | O que é |
|---|---|
| [`docs/po/01-briefing-do-po.md`](docs/po/01-briefing-do-po.md) | Briefing do produto: problema, histórias, regras e escopo |
| [`docs/po/02-conversa-com-a-clinica.md`](docs/po/02-conversa-com-a-clinica.md) | Transcrição de uma conversa do PO com a recepção e com a dona da rede |
| [`docs/po/03-lista-de-espera-atual.csv`](docs/po/03-lista-de-espera-atual.csv) | A planilha que a recepção usa hoje |

Os nomes e telefones da planilha são fictícios. Não envie mensagem para esses números.

Como na vida real, o material não é perfeito. Faz parte do trabalho perceber isso e decidir o que fazer.

## O que entregar

### 1. `SPEC.md`, antes do código

A especificação técnica da primeira versão, escrita para o PO e para quem for manter o projeto depois. Ela precisa responder:

1. **Entendimento:** qual problema a v1 resolve, com suas palavras, em poucas linhas.
2. **Pontos em aberto e conflitos:** o que você encontrou no material, o que decidiu para a v1 e o que levaria ao PO.
3. **Escopo da v1:** o que entra, o que fica de fora e por quê. Você não vai conseguir fazer tudo; o corte faz parte da avaliação.
4. **Modelo de dados:** tabelas, relações e campos principais.
5. **Regra de priorização:** como o sistema ordena os pacientes para uma vaga, explicada de um jeito que o PO entenda.
6. **Fluxos e telas:** os caminhos principais da recepção. Rascunho em texto serve.
7. **Segurança e dados pessoais.**
8. **Riscos e próximos passos.**

Não queremos um documento longo: duas a quatro páginas bem pensadas valem mais que dez genéricas. Se mudar de ideia durante a implementação, atualize a spec e registre o que mudou.

### 2. A primeira versão funcionando

O alvo são as histórias H1 a H4 do briefing: cadastro na lista, lista com filtros, registro de vaga com candidatos ordenados e resultado da oferta. Preferimos o fluxo principal funcionando de ponta a ponta a muitas telas pela metade.

Para caber no tempo:

- unidades, profissionais e procedimentos podem vir só do seed, sem tela de cadastro;
- login com um usuário criado no painel do Supabase basta, sem tela de cadastro de usuário;
- na H2, um filtro funcionando basta;
- as histórias H5 a H9 não são esperadas.

Inclua testes da regra que mais importa: quem é candidato para uma vaga e em que ordem. Não esperamos cobertura alta.

### 3. `README.md` do projeto

Como rodar, o que ficou pronto, o que não ficou e o que você faria com mais tempo. Inclua uma linha `Tempo gasto: X h`.

### 4. `USO-DE-IA.md`

Pode usar IA à vontade (Claude Code, Cursor, Copilot, ChatGPT, o que preferir). É assim que trabalhamos. Em troca, conte em poucos parágrafos:

- quais ferramentas usou e para quê;
- o que você delegou e o que escreveu ou revisou de perto;
- pelo menos um momento em que a IA errou, sugeriu algo ruim ou você discordou, e o que fez a respeito.

Se usou arquivo de instruções para o agente (`CLAUDE.md`, `AGENTS.md`, `.cursorrules` e afins), comite junto. Se preferir não usar IA, tudo bem: conte por que decidiu assim.

Na entrevista vamos conversar sobre o código: você precisa saber explicar qualquer trecho que entregou.

## Stack

Obrigatória: **React + Vite + TypeScript** no front e **Supabase** (Postgres e Auth) no back. É a stack que usamos no dia a dia, junto com Tailwind, shadcn/ui, TanStack Query, React Hook Form e Zod. Essas últimas não são obrigatórias, mas são bem-vindas.

- Use um projeto gratuito seu no [supabase.com](https://supabase.com) ou o Supabase local (`supabase start`, que precisa de Docker).
- O banco precisa estar versionado em `supabase/migrations`, com um seed de exemplo, para conseguirmos subir o projeto do zero.
- Entregue um `.env.example` só com os nomes das variáveis, sem valores. O `.env` não vai para o repositório.
- Não precisa publicar o app. Infraestrutura e deploy não são avaliados.

## Tempo

Esperamos **3 a 4 horas** de trabalho, com prazo de **3 dias corridos** a partir do recebimento. Uma divisão possível: 20 minutos de leitura, 45 minutos de spec, 2h15 de código e 20 minutos para o README e o `USO-DE-IA.md`.

Se chegar às 4 horas, pare e registre no README o que faria em seguida. Não ganha ponto quem trabalhou mais tempo.

Faça commits pequenos ao longo do caminho, começando pela spec. O histórico também conta.

## Dúvidas

Você pode mandar perguntas sobre o produto para guilherme@digiodonto.com nas primeiras 24 horas. Respondemos como o PO responderia, no mesmo dia útil.

Não é obrigatório, e o prazo não para enquanto espera a resposta: siga com uma premissa registrada na spec e ajuste se a resposta mudar alguma coisa. Uma premissa bem registrada vale tanto quanto uma pergunta respondida.

## Como entregar

1. Suba o projeto, com o seu histórico de commits, para um repositório **privado** no seu GitHub.
2. Dê acesso de leitura ao usuário **DigiOdonto** no GitHub.
3. Responda o e-mail do desafio com o link até o fim do prazo.

## Próxima etapa

Uma conversa de 45 minutos: você apresenta a spec e o app em 10 minutos e depois conversamos sobre as suas decisões, incluindo uma mudança de requisito discutida ao vivo, sem código. Deixe o projeto rodando para esse dia.

## O que avaliamos

- Entendimento do problema e tratamento das lacunas do material.
- Qualidade das decisões e dos cortes de escopo.
- Modelo de dados e cuidado com dados pessoais.
- Código funcionando, legível e bem organizado.
- Testes da regra de priorização. Não esperamos cobertura alta.
- Clareza da comunicação: spec, README e commits.
- Critério no uso de IA.

Não avaliamos visual caprichado nem deploy.
