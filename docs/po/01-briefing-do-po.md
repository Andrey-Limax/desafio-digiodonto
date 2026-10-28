# Briefing: Lista de Espera Inteligente

| | |
|---|---|
| **Produto** | Encaixe (nome provisório) |
| **Cliente piloto** | Rede Odonto Aurora: 3 unidades (Centro, Zona Norte e Zona Sul) |
| **Versão** | 0.3, de 09/10/2026 |
| **Status** | Pronto para discovery técnico |

## 1. Contexto

A Rede Odonto Aurora tem a agenda de avaliação cheia com duas a três semanas de antecedência. Ao mesmo tempo, todos os dias há cancelamentos e desmarcações em cima da hora.

Hoje, quando uma vaga abre, a recepção consulta uma planilha com a "lista de espera", procura alguém que talvez possa vir e manda mensagem pelo WhatsApp. Pela estimativa da própria recepção, a maioria das vagas que abrem com menos de 24 horas de antecedência acaba ficando vazia.

## 2. Problema

Quando uma vaga abre de última hora, a recepção não consegue encontrar rápido quem da lista de espera pode ocupá-la, e o horário se perde.

## 3. Objetivo da primeira versão

Dar à recepção uma ferramenta para:

1. manter a lista de espera organizada;
2. ao registrar uma vaga que abriu, ver em segundos quem são os melhores candidatos;
3. registrar o que aconteceu com cada oferta.

## 4. Quem usa

- **Recepcionista** (usuária principal): cadastra pacientes na lista, registra vagas e faz o contato.
- **Gerente da unidade:** quer saber quantas vagas foram recuperadas.
- O paciente **não** usa o sistema na v1.

## 5. Histórias de usuário

### Must

- **H1.** Como recepcionista, quero cadastrar um paciente na lista de espera com nome, telefone, o que ele quer fazer e quando pode vir, para não depender da planilha.
- **H2.** Como recepcionista, quero ver a lista de espera organizada e filtrar por profissional, procedimento e disponibilidade.
- **H3.** Como recepcionista, quero registrar uma vaga que abriu (data, horário e profissional) e ver os pacientes compatíveis na ordem em que devo contatá-los.
- **H4.** Como recepcionista, quero registrar o resultado do contato (aceitou, recusou, não respondeu), para que quem aceitou saia da lista e eu não contate a mesma pessoa duas vezes pela mesma vaga.

### Should

- **H5.** Importar a planilha atual (anexo 03) para não recadastrar tudo à mão.
- **H6.** Ver o histórico de ofertas de um paciente.
- **H7.** Como gerente, ver quantas vagas foram preenchidas pela lista na semana.

### Could

- **H8.** Um botão que abre o WhatsApp com a mensagem pronta para o paciente.
- **H9.** Tirar da lista automaticamente quem está esperando há muito tempo.

## 6. Regras de negócio

- **R1.** Quem está esperando há mais tempo tem prioridade.
- **R2.** Só aparece como candidato quem tem disponibilidade compatível com o dia e o período da vaga.
- **R3.** Se o paciente quer um profissional específico, só aparece nas vagas desse profissional.
- **R4.** A vaga é oferecida a um paciente por vez. Se ele não responder, passa para o próximo.
- **R5.** O paciente que recusar 3 ofertas sai da lista.
- **R6.** Períodos: manhã das 8h às 12h, tarde das 12h às 18h e noite das 18h às 20h.

## 7. Fora do escopo da v1

- Integração com o sistema de agenda da clínica: a vaga é registrada à mão.
- Envio automático de mensagens.
- Aplicativo para o paciente.
- Pagamentos.

## 8. Requisitos não funcionais

- Uso principal no computador da recepção.
- Precisa ser simples: a recepção atende telefone e balcão ao mesmo tempo e não tem paciência para telas com muitos campos.
- A diretoria pediu cuidado com os dados dos pacientes.

## 9. Como vamos medir o sucesso

- Vagas de última hora preenchidas pela lista, sobre o total de vagas que abriram.
- Tempo entre registrar a vaga e confirmar um paciente.

## 10. Perguntas em aberto

- As três unidades vão usar o mesmo sistema? Cada uma com a sua lista?
- O paciente pode estar na lista de mais de uma unidade?
