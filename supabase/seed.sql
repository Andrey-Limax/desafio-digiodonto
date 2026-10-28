-- ==============================================================================
-- SEED: supabase/seed.sql
-- Encaixe v1 - Rede Odonto Aurora
--
-- PENDÊNCIAS DA PLANILHA ORIGINAL (docs/po/03-lista-de-espera-atual.csv):
-- 1. Gustavo Henrique Melo: sem telefone na planilha. Foi deixado FORA do seed,
--    pois telefone é campo obrigatório para contato de encaixe.
-- 2. Rafael Nunes: telefone estava sem DDD ("9 9000-0103"). Padronizado com DDD 81
--    ("81990000103") sob premissa a ser confirmada com a recepção.
-- 3. Antônio Carlos Silva: telefone com 8 dígitos ("81 9000-0106"). Padronizado com 9
--    dígitos ("81990000106").
-- ==============================================================================

do $$
declare
    -- IDs de Unidades
    v_u_centro uuid := '11111111-1111-1111-1111-111111111101';
    v_u_norte  uuid := '11111111-1111-1111-1111-111111111102';
    v_u_sul    uuid := '11111111-1111-1111-1111-111111111103';

    -- IDs de Profissionais
    v_p_paula  uuid := '22222222-2222-2222-2222-222222222201';
    v_p_caio   uuid := '22222222-2222-2222-2222-222222222202';

    -- IDs de Procedimentos
    v_proc_aval    uuid := '33333333-3333-3333-3333-333333333301';
    v_proc_ret     uuid := '33333333-3333-3333-3333-333333333302';
    v_proc_limp    uuid := '33333333-3333-3333-3333-333333333303';
    v_proc_impl    uuid := '33333333-3333-3333-3333-333333333304';
    v_proc_orto    uuid := '33333333-3333-3333-3333-333333333305';
begin

    -- 1. Inserção de Unidades
    insert into unidades (id, nome) values
        (v_u_centro, 'Centro'),
        (v_u_norte,  'Zona Norte'),
        (v_u_sul,    'Zona Sul')
    on conflict (id) do nothing;

    -- 2. Inserção de Profissionais
    insert into profissionais (id, nome) values
        (v_p_paula, 'Dra. Paula'),
        (v_p_caio,  'Dr. Caio')
    on conflict (id) do nothing;

    -- 3. Relação Profissionais x Unidades
    -- Dra. Paula atende no Centro e na Zona Sul; Dr. Caio atende na Zona Norte
    insert into profissionais_unidades (profissional_id, unidade_id) values
        (v_p_paula, v_u_centro),
        (v_p_paula, v_u_sul),
        (v_p_caio,  v_u_norte)
    on conflict (profissional_id, unidade_id) do nothing;

    -- 4. Inserção de Procedimentos
    insert into procedimentos (id, nome, duracao_minutos) values
        (v_proc_aval, 'Avaliação', 30),
        (v_proc_ret,  'Retorno', 30),
        (v_proc_limp, 'Limpeza', 60),
        (v_proc_impl, 'Avaliação Implante', 30),
        (v_proc_orto, 'Avaliação Ortodontia', 30)
    on conflict (id) do nothing;

    -- 5. Inserção dos Pacientes da Planilha Tratada
    -- Caso 1: Marcos Vinícius duplicado na planilha (03/06 e 26/07). Unificado com data mais antiga e turnos somados
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Marcos Vinícius Albuquerque', '81990000101', null, v_proc_aval, null, v_u_centro,
        array['seg','ter','qua','qui','sex','sab'], array['manha','tarde'], null, false, 'Ligou duas vezes; unificado no cadastro', 0, 'aguardando', '2026-06-03 08:00:00-03'
    );

    -- Caso 2: Patrícia Gomes
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Patrícia Gomes', '81990000102', null, v_proc_aval, v_p_paula, v_u_sul,
        array['ter','qui'], array['tarde'], null, false, 'Quer clareamento depois', 0, 'aguardando', '2026-06-10 09:00:00-03'
    );

    -- Caso 3: Rafael Nunes (Telefone ajustado de "9 9000-0103" para DDD 81)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Rafael Nunes', '81990000103', null, v_proc_limp, null, v_u_centro,
        array['seg','ter','qua','qui','sex','sab'], array['manha','tarde','noite'], null, false, 'DDD 81 inferido da região', 0, 'aguardando', '2026-06-15 10:00:00-03'
    );

    -- Caso 4: Beatriz Lima (Menor de idade, tel da mãe Sandra, depois das 17h)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Beatriz Lima', '81990000104', 'Sandra (mãe)', v_proc_orto, v_p_caio, v_u_norte,
        array['seg','ter','qua','qui','sex','sab'], array['tarde','noite'], '17:00:00', false, 'Menor de idade, falar com a mãe', 0, 'aguardando', '2026-06-22 11:00:00-03'
    );

    -- Caso 5: Juliana Freitas
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Juliana Freitas', '81990000105', null, v_proc_impl, null, v_u_centro,
        array['seg','ter','qua','qui','sex'], array['manha'], null, false, null, 0, 'aguardando', '2026-07-01 08:30:00-03'
    );

    -- Caso 6: Antônio Carlos Silva (Telefone padronizado com 9 dígitos)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Antônio Carlos Silva', '81990000106', null, v_proc_aval, v_p_paula, v_u_sul,
        array['sab'], array['tarde'], null, false, 'Não atende de manhã', 0, 'aguardando', '2026-07-05 14:00:00-03'
    );

    -- Caso 7: Fernanda Rocha (Paciente com DOR aguda)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Fernanda Rocha', '81990000107', null, v_proc_aval, null, v_u_centro,
        array['seg','ter','qua','qui','sex','sab'], array['manha','tarde','noite'], null, true, 'DOR no dente de trás, encaixar rápido', 0, 'aguardando', '2026-07-12 09:15:00-03'
    );

    -- Caso 8: Lucas Pereira (Já AGENDADO na planilha original)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Lucas Pereira', '81990000108', null, v_proc_aval, null, v_u_norte,
        array['seg','ter','qua','qui','sex','sab'], array['tarde'], null, false, 'AGENDADO em 20/09', 0, 'agendado', '2026-07-19 15:00:00-03'
    );

    -- Caso 9: Camila Duarte
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Camila Duarte', '81990000110', null, v_proc_impl, v_p_caio, v_u_norte,
        array['qua'], array['manha','tarde','noite'], null, false, null, 0, 'aguardando', '2026-08-02 10:00:00-03'
    );

    -- Caso 10: Roberto Farias
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Roberto Farias', '81990000111', null, v_proc_ret, v_p_paula, v_u_centro,
        array['seg','ter','qua','qui','sab'], array['manha','tarde','noite'], null, false, 'Qualquer dia menos sexta', 0, 'aguardando', '2026-08-09 11:30:00-03'
    );

    -- Caso 11: Aline Moura
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Aline Moura', '81990000112', null, v_proc_aval, null, v_u_norte,
        array['seg','ter','qua','qui','sex'], array['noite'], '18:00:00', false, 'Só depois do trabalho', 0, 'aguardando', '2026-08-14 18:20:00-03'
    );

    -- Caso 12: Sabrina Costa (Recusou 2x por horário -> recusas_count = 0 porque horário não penaliza)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Sabrina Costa', '81990000114', null, v_proc_limp, null, v_u_sul,
        array['sex'], array['tarde'], null, false, 'Recusou 2x por causa do horário', 0, 'aguardando', '2026-08-27 16:00:00-03'
    );

    -- Caso 13: Diego Araújo
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Diego Araújo', '81990000115', null, v_proc_aval, v_p_caio, v_u_norte,
        array['seg','qua','sex'], array['manha','tarde','noite'], null, false, null, 0, 'aguardando', '2026-09-03 09:00:00-03'
    );

    -- Caso 14: Cristina Barros (Topa qualquer unidade -> unidade_id = null)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Cristina Barros', '81990000116', null, v_proc_orto, null, null,
        array['seg','ter','qua','qui','sex','sab'], array['tarde'], null, false, 'Topa ir em qualquer unidade', 0, 'aguardando', '2026-09-05 14:30:00-03'
    );

    -- Caso 15: Tiago Ribeiro (Declarou que não quer mais -> status = desistiu)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Tiago Ribeiro', '81990000117', null, v_proc_aval, null, v_u_sul,
        array['seg','ter','qua','qui','sex','sab'], array['manha'], null, false, 'Disse que não quer mais', 0, 'desistiu', '2026-09-10 08:45:00-03'
    );

    -- Caso 16: Larissa Teixeira
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Larissa Teixeira', '81990000118', null, v_proc_impl, null, v_u_centro,
        array['seg','ter','qua','qui','sex','sab'], array['manha','tarde','noite'], null, false, null, 0, 'aguardando', '2026-09-12 11:00:00-03'
    );

    -- Caso 17: Pedro Henrique Lopes (Menor, pai Márcio, depois das 17h)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Pedro Henrique Lopes', '81990000119', 'Márcio (pai)', v_proc_aval, v_p_paula, v_u_sul,
        array['seg','ter','qua','qui','sex','sab'], array['tarde','noite'], '17:00:00', false, 'Menor, falar com o pai Márcio', 0, 'aguardando', '2026-09-18 17:15:00-03'
    );

    -- Caso 18: Vanessa Cardoso (Paciente com DOR forte)
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Vanessa Cardoso', '81990000120', null, v_proc_aval, null, v_u_norte,
        array['seg','ter','qua','qui','sex','sab'], array['manha','tarde','noite'], null, true, 'Dor forte, já tomou remédio', 0, 'aguardando', '2026-09-22 09:30:00-03'
    );

    -- Caso 19: Eduardo Martins
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Eduardo Martins', '81990000121', null, v_proc_aval, null, v_u_centro,
        array['ter'], array['manha'], null, false, null, 0, 'aguardando', '2026-09-25 08:30:00-03'
    );

    -- Caso 20: Natália Souza
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Natália Souza', '81990000122', null, v_proc_limp, v_p_paula, v_u_centro,
        array['sab'], array['manha'], null, false, null, 0, 'aguardando', '2026-09-30 09:00:00-03'
    );

    -- Caso 21: Bruno Carvalho
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Bruno Carvalho', '81990000123', null, v_proc_aval, null, v_u_sul,
        array['seg','ter','qua','qui','sex','sab'], array['tarde'], null, false, null, 0, 'aguardando', '2026-10-02 14:00:00-03'
    );

    -- Caso 22: Isabela Monteiro
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Isabela Monteiro', '81990000124', null, v_proc_impl, v_p_caio, v_u_norte,
        array['seg','ter','qua','qui','sex','sab'], array['manha'], null, false, null, 0, 'aguardando', '2026-10-06 10:15:00-03'
    );

    -- Caso 23: Felipe Azevedo
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Felipe Azevedo', '81990000125', null, v_proc_aval, null, v_u_centro,
        array['seg','ter','qua','qui','sex'], array['noite'], null, false, null, 0, 'aguardando', '2026-10-09 18:30:00-03'
    );

    -- Caso 24: Renata Batista
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Renata Batista', '81990000126', null, v_proc_aval, null, v_u_sul,
        array['seg','ter','qua','qui','sex','sab'], array['manha','tarde','noite'], null, false, null, 0, 'aguardando', '2026-10-13 11:30:00-03'
    );

    -- Caso 25: Sandra Pinheiro
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Sandra Pinheiro', '81990000127', null, v_proc_limp, null, v_u_centro,
        array['seg','ter','qua','qui','sex','sab'], array['manha'], null, false, null, 0, 'aguardando', '2026-10-16 08:30:00-03'
    );

    -- Caso 26: Márcia Vieira
    insert into pacientes_espera (
        nome, telefone, responsavel_nome, procedimento_id, profissional_id, unidade_id,
        dias_semana, periodos, a_partir_das, urgencia_dor, observacoes, recusas_count, status, data_entrada
    ) values (
        'Márcia Vieira', '81990000128', null, v_proc_aval, null, v_u_norte,
        array['qui'], array['manha','tarde','noite'], null, false, 'Veio pelo Instagram', 0, 'aguardando', '2026-10-20 16:45:00-03'
    );

end $$;
