# SPEC - Encaixe v1

## 1. Entendimento

Quando um paciente desmarca em cima da hora, a recepção abre uma planilha desatualizada e tenta adivinhar quem pode vir. Na maioria das vezes o horário fica vazio.

A v1 resolve isso: a recepção registra a vaga que abriu, o sistema mostra na hora quem da lista pode ocupá-la e em que ordem chamar. O contato e o agendamento no sistema da clínica continuam sendo feitos pela recepção.

---

## 2. Pontos em aberto e conflitos

Encontrei divergências entre o briefing e a conversa com a clínica, e tomei decisões práticas para a v1:

**Oferecer a vaga para um ou para vários ao mesmo tempo?**
O briefing diz um por vez. A Joana contata até três de uma vez porque esperar resposta de um só faz perder a vaga. Decidi permitir até 3 ofertas abertas por vaga. Quem responder primeiro fica com a vaga e as outras ofertas abertas viram "vaga preenchida".

**Qual a prioridade de chamada?**
O briefing diz que quem espera há mais tempo vem primeiro. A Joana passa paciente com dor na frente de todo mundo. A Dra. Helena quer implante e ortodontia antes de avaliação comum, mas disse que "isso ainda precisa fechar na diretoria". Decidi que dor passa na frente, depois vem quem espera há mais tempo. A regra de implante e ortodontia existe no código isolada por uma flag (`priorizarImplanteOrto = false`), pronta para ser ligada se a diretoria aprovar.

**Paciente com dor ignora as restrições?**
Decidi que não. O paciente com dor ainda precisa ser compatível com a unidade, com o profissional e com a disponibilidade de dia e turno para poder ir à consulta. Ele só ganha prioridade máxima na ordenação.

**O que conta como recusa?**
O briefing tira o paciente após 3 recusas. A Joana diferencia: recusar por horário ruim não deveria punir, "não preciso mais" tira na hora. Decidi que `recusou_horario` não soma no contador. Apenas `recusou_sem_motivo` soma, inativando o paciente ao atingir 3 recusas.

**Disponibilidade "depois das 17h":**
Na planilha há pacientes que só podem depois das 17h. Gravar apenas como noite faria o paciente sumir de vagas entre 17h e 18h. A solução para a v1: marcar turnos tarde e noite com o campo opcional `a_partir_das = 17:00`.

**Duração da vaga e procedimentos:**
A vaga tem `duracao_minutos`. Uma vaga de 60 minutos aceita limpeza (60 min) ou avaliação/retorno (30 min). Uma vaga de 30 minutos não aceita limpeza.

**Levar ao PO:**
- A diretoria aprovou a prioridade de implante/ortodontia? Se sim, antes ou depois de quem espera há mais tempo?
- O limite de 3 ofertas simultâneas está certo?
- A clínica atende no sábado? Em que horário?
- Quem não responde uma oferta deve contar como recusa?

---

## 3. Escopo da v1

**Entra:**
- Login com usuário criado no painel do Supabase
- H1: cadastrar paciente na lista com nome, telefone, procedimento, dias e turnos disponíveis, horário mínimo opcional, profissional, unidade, se tem dor, responsável quando menor
- H2: ver a lista com filtro por profissional
- H3: registrar vaga cancelada e ver os candidatos ordenados
- H4: registrar o resultado do contato e fechar a vaga quando alguém aceitar
- Atualização direta de status via cliente Supabase no front-end

**Fica de fora:**
- H5: importação da planilha. Os dados entram pelo seed do banco
- H6: histórico por paciente
- H7: painel de vagas recuperadas para a gerente. Prioridade da v2
- H8: botão do WhatsApp (wa.me)
- H9: remoção automática de quem espera há muito tempo
- Cadastro de unidades, profissionais e procedimentos. Vêm do seed
- Integração com o sistema de agenda

**Sobre a planilha atual:**
- Marcos Vinícius aparece duas vezes com telefones parecidos. Mantive uma entrada só, com a data mais antiga e turnos somados
- Lucas Pereira está marcado como já agendado. Entrou com status `agendado`
- Tiago Ribeiro disse que não quer mais. Entrou com status `desistiu`
- Gustavo Melo não tem telefone. Ficou fora do seed porque telefone é obrigatório
- Rafael Nunes tem o telefone sem DDD. Ficou como pendência anotada

---

## 4. Modelo de dados

```
unidades (id, nome)
    │
    ├──< profissionais_unidades (profissional_id, unidade_id)
    │         │
    │    profissionais (id, nome)
    │         │
    │         ├──< pacientes_espera.profissional_id (nulo = qualquer)
    │         └──< vagas.profissional_id
    │
    ├──< pacientes_espera.unidade_id (nulo = qualquer)
    └──< vagas.unidade_id

procedimentos (id, nome, duracao_minutos)
    └──< pacientes_espera.procedimento_id

pacientes_espera ──< ofertas.paciente_id
vagas ──< ofertas.vaga_id
```

**unidades**: id, nome. As 3 clínicas (Centro, Zona Norte, Zona Sul).

**profissionais**: id, nome.

**profissionais_unidades**: profissional_id, unidade_id. Tabela de ligação N:N. Permite que a Dra. Paula atenda no Centro e na Zona Sul sem duplicar registro nem usar array de ids.

**procedimentos**: id, nome, duracao_minutos. Avaliação, retorno, avaliação de implante e avaliação de ortodontia duram 30 min. Limpeza dura 60 min.

**pacientes_espera**: id, nome, telefone (só dígitos), responsavel_nome, procedimento_id, profissional_id, unidade_id, dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada. Profissional e unidade nulos significam "qualquer". Status possíveis: `aguardando`, `agendado`, `desistiu`, `inativo_recusas`.

**vagas**: id, unidade_id, profissional_id, data, hora_inicio, duracao_minutos, status. O turno é calculado pela hora de início (08h às 12h manhã, 12h às 18h tarde, 18h às 20h noite), sem coluna redundante. Status possíveis: `aberta`, `preenchida`, `cancelada`.

**ofertas**: id, vaga_id, paciente_id, resultado, created_at, respondido_em. Chave única por vaga_id e paciente_id para não ofertar duas vezes a mesma vaga para a mesma pessoa. Resultados: `aguardando`, `aceitou`, `recusou_horario`, `recusou_sem_motivo`, `nao_precisa_mais`, `nao_respondeu`, `vaga_preenchida`.

**Atualização do resultado da oferta:**
O registro do resultado é feito direto pelo front-end em TypeScript usando o cliente do Supabase. Quando o paciente aceita a oferta, o sistema atualiza a vaga para `preenchida`, a oferta para `aceitou`, o paciente para `agendado` e as demais ofertas da mesma vaga para `vaga_preenchida`. Em caso de recusa sem motivo, o sistema incrementa o contador de recusas e inativa o paciente ao atingir 3 recusas.

---

## 5. Regra de priorização

Ao registrar uma vaga, o sistema monta a lista em dois passos.

**Primeiro: quem é elegível para a vaga?**
- Status igual a `aguardando`
- Ainda não recebeu oferta para esta vaga
- Unidade compatível (mesma unidade ou aceita qualquer)
- Profissional compatível (mesmo profissional ou aceita qualquer)
- Dia da semana e turno compatíveis com a vaga
- Se tiver horário mínimo (`a_partir_das`), a vaga não pode iniciar antes
- Procedimento cabe na duração da vaga (duração do procedimento <= duração da vaga)

**Segundo: em que ordem chamar?**
1. Quem está com dor vem primeiro
2. Se `priorizarImplanteOrto` estiver ativa: implante e ortodontia na frente
3. Quem espera há mais tempo (data de entrada mais antiga)
4. Empate: pelo id

dor é urgência e passa na frente. Fora isso, quem espera há mais tempo tem a vez.

---

## 6. Fluxos e telas

**Login:** tela simples de e-mail e senha com Supabase Auth.

**Aba Lista de espera:** tabela dos pacientes aguardando. Mostra nome, telefone ou responsável, procedimento, alerta visual de dor, contador de recusas, dias na fila e filtro por profissional. Botão para cadastrar novo paciente abre formulário rápido.

**Aba Vagas:** formulário para registrar a vaga que abriu. Lista de vagas abertas. Ao selecionar uma vaga, exibe os candidatos ordenados e o limite de até 3 contatos simultâneos. Botões para registrar o resultado de cada oferta. Ao confirmar aceite, exibe o aviso em destaque: "Lembre de lançar o agendamento no sistema da clínica."

---

## 7. Segurança e dados pessoais

- RLS ativo em todas as tabelas: acesso permitido apenas para usuários autenticados.
- Credenciais no `.env`, fora do repositório Git. `.env.example` versionado sem valores.
- Apenas dados necessários para o contato e o encaixe. Sem CPF nem histórico clínico.
- Aviso no campo de observações para não inserir prontuário ou anotações médicas.

---

## 8. Riscos e próximos passos

**Riscos da v1:**
- Falta de integração com a agenda: a recepção precisa lançar o agendamento no sistema oficial manualmente. Mitigado pelo aviso em tela.
- Limite de 3 ofertas controlado no front na v1: duas pessoas clicando no mesmo milissegundo poderiam abrir uma 4ª oferta. Na v2 essa contagem vai para o banco.

**Próximos passos:**
1. Painel com métricas de vagas recuperadas na semana para a diretoria (H7)
2. Importação da planilha via tela (H5)
3. Histórico completo de ofertas por paciente (H6)
4. Link direto com mensagem pronta no WhatsApp (H8)
5. Alerta para pacientes há muito tempo na fila antes de inativar (H9)
