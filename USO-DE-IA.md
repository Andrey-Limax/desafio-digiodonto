 Uso de IA no projeto

Pra fazer a v1 do Encaixe eu usei o Claude e o Gemini no chat para uma discussão inicial de tudo. Depois usei o hermes com o gemini (antigravity) pra adiantar o setup inicial e a parte repetitiva, porque 3 a 4 horas é pouco tempo, mantive o controle das decisões de negócio e do código principal.

O que deixei a IA gerar foi mais o esqueleto do projeto com Vite e React, o CSS básico e a transformação da planilha de pacientes pro seed do Postgres, pra não perder tempo digitando 25 inserts na mão. A estrutura inicial dos testes no Vitest também veio dela.

A parte da regra de negócio eu planejei e acompanhei de perto. A recepcionista falou que chamava até 3 pessoas de uma vez porque senão perdia a vaga, dor passa na frente de todo mundo. A Dra. Helena falou sobre priorizar implante e orto mas disse que a diretoria ainda ia fechar, então deixei essa regra pronta no código isolada numa flag desligada (priorizarImplanteOrto = false), se aprovado é só trocar pra true.

Teve alguns momentos que a IA viajou ou sugeriu coisa ruim e ai eu tive que mudar e intervir:

Primeiro ela tentou criar uma função em PL/pgSQL no banco com SECURITY DEFINER pra cuidar do aceite da vaga. Achei muito complexo pra uma v1, além de rodar com permissão de superusuário no Postgres. Preferi tirar essa função do banco e fazer os updates direto no TypeScript com o cliente do Supabase, deixando o banco só com as tabelas e RLS.

Depois, olhando o código de registrar a oferta no front, percebi que se a recepcionista desse dois cliques rápidos em recusar sem motivo, ia somar 2 faltas pro mesmo paciente. Mandei colocar uma trava checando se a oferta ainda tava aguardando antes de somar a falta, e desabilitar o botão enquanto salva.

Validei tudo rodando os 14 testes no Vitest e testando o fluxo direto na tela com o banco na nuvem do Supabase.
