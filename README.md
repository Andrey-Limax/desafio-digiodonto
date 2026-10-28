# Encaixe - Rede Odonto Aurora (v1)

Sistema pra recepção da Rede Odonto Aurora conseguir preencher rápido as vagas de avaliação e procedimentos que abrem quando alguém desmarca em cima da hora.

Tempo gasto: 3h35

---

## Como rodar o projeto

### 1. Banco no Supabase (Nuvem)

1. Cria um projeto gratuito no [supabase.com](https://supabase.com).
2. Vai no **SQL Editor** no painel do Supabase.
3. Cola e roda o arquivo `supabase/migrations/20261028000001_create_schema.sql` pra criar as tabelas e o RLS.
4. Depois cola e roda o `supabase/seed.sql` pra carregar os dentistas, unidades, procedimentos e os pacientes da planilha.
5. Em **Authentication > Users**, clica em **Add user > Create user**, coloca um e-mail e senha qualquer e marca a caixinha **Auto Confirm User?** pra liberar o login na hora sem precisar validar e-mail.

### 2. Variáveis de ambiente

Copia o arquivo de exemplo:

```bash
cp .env.example .env
```

Pega a URL do projeto e a anon key em **Project Settings > API** e preenche no `.env`:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
```

### 3. Rodar

Instala as dependências:

```bash
npm install
```

Roda os testes da regra de priorização:

```bash
npm test
```

Sobe o projeto local:

```bash
npm run dev
```

Abre no navegador em `http://localhost:5173`.

---

## O que entrou na v1

- Login simples com Supabase Auth pro pessoal da recepção.
- H1: cadastro rápido de paciente com telefone validado com DDD, responsável obrigatório se for menor, dias da semana, turnos e marcação se tá com dor.
- H2: lista com os pacientes esperando, mostrando quem tá com dor no topo, tempo de espera, faltas e filtro por dentista.
- H3: cadastro de vaga desmarcada (o sistema calcula o turno sozinho pela hora de início) e busca os candidatos na ordem certa.
- H4: contato com até 3 pacientes ao mesmo tempo por vaga. Se aceitar fecha a vaga, agenda o paciente e avisa pra lançar na agenda oficial da clínica. Se recusar por horário não perde a vez, e recusa sem motivo inativa depois de 3 vezes.
- Suporte a tema claro e escuro salvando no navegador.
- 14 testes unitários com Vitest cobrindo a regra de priorização de ponta a ponta.

---

## Decisões que tomei

1. Paciente com dor passa na frente de todo mundo na fila, mas ainda precisa bater com a unidade, o dentista e o turno da vaga pra conseguir ir na clínica.
2. A Dra. Helena queria priorizar implante e ortodontia antes de avaliação normal, mas disse que a diretoria ainda ia fechar isso. Deixei essa regra pronta no código desligada por padrão (flag `priorizarImplanteOrto = false`).
3. Na planilha original o Marcos Vinícius tava duplicado (juntei numa linha só com a data mais antiga e os turnos somados), Lucas já tava agendado, Tiago tinha desistido e o Gustavo ficou fora porque não tinha telefone pra contato.

---

## O que ficou pra v2

- H5: importar a planilha direto por upload na tela (pro piloto resolvi no seed do banco).
- H6: histórico de ofertas no perfil do paciente.
- H7: tela com métricas de vagas salvas na semana que a Dra. Helena pediu pra ver no celular.
- H8: botão pra abrir o WhatsApp com mensagem pronta.
- H9: rotina pra limpar automaticamente quem tá há meses na fila sem retorno.
