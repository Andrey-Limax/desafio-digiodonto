-- 1. Unidades (As 3 unidades da rede)
create table if not exists unidades (
    id uuid primary key default gen_random_uuid(),
    nome text not null unique,
    created_at timestamptz not null default now()
);

-- 2. Profissionais (Dentistas)
create table if not exists profissionais (
    id uuid primary key default gen_random_uuid(),
    nome text not null,
    created_at timestamptz not null default now()
);

-- 3. Profissionais x Unidades (Relação N:N para quem atende em mais de uma unidade)
create table if not exists profissionais_unidades (
    profissional_id uuid not null references profissionais(id) on delete cascade,
    unidade_id uuid not null references unidades(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (profissional_id, unidade_id)
);

-- 4. Procedimentos (Duração em minutos: avaliação/retorno 30min, limpeza 60min)
create table if not exists procedimentos (
    id uuid primary key default gen_random_uuid(),
    nome text not null unique,
    duracao_minutos int not null check (duracao_minutos > 0),
    created_at timestamptz not null default now()
);

-- 5. Pacientes em Espera (Fila da recepção)
create table if not exists pacientes_espera (
    id uuid primary key default gen_random_uuid(),
    nome text not null,
    telefone text not null,
    responsavel_nome text,
    procedimento_id uuid not null references procedimentos(id),
    profissional_id uuid references profissionais(id), -- Nulo = qualquer profissional
    unidade_id uuid references unidades(id),           -- Nulo = qualquer unidade
    dias_semana text[] not null,
    periodos text[] not null,
    a_partir_das time,
    urgencia_dor boolean not null default false,
    observacoes text,
    recusas_count int not null default 0 check (recusas_count >= 0),
    status text not null default 'aguardando' check (status in ('aguardando', 'agendado', 'inativo_recusas', 'desistiu')),
    data_entrada timestamptz not null default now()
);

-- Telefone único apenas entre pacientes com status 'aguardando'
create unique index if not exists idx_pacientes_telefone_aguardando 
on pacientes_espera (telefone) 
where status = 'aguardando';

-- 6. Vagas (Horários desmarcados na clínica)
-- O turno não é coluna; é calculado com base na hora_inicio
create table if not exists vagas (
    id uuid primary key default gen_random_uuid(),
    unidade_id uuid not null references unidades(id),
    profissional_id uuid not null references profissionais(id),
    data date not null,
    hora_inicio time not null,
    duracao_minutos int not null default 30 check (duracao_minutos > 0),
    status text not null default 'aberta' check (status in ('aberta', 'preenchida', 'cancelada')),
    created_at timestamptz not null default now()
);

-- 7. Ofertas (Contatos realizados pela recepção para uma vaga)
create table if not exists ofertas (
    id uuid primary key default gen_random_uuid(),
    vaga_id uuid not null references vagas(id) on delete cascade,
    paciente_id uuid not null references pacientes_espera(id) on delete cascade,
    resultado text not null default 'aguardando' check (resultado in (
        'aguardando',
        'aceitou',
        'recusou_horario',
        'recusou_sem_motivo',
        'nao_precisa_mais',
        'nao_respondeu',
        'vaga_preenchida'
    )),
    created_at timestamptz not null default now(),
    respondido_em timestamptz,
    unique (vaga_id, paciente_id)
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Liberado para usuários autenticados via Supabase Auth
-- ==============================================================================

alter table unidades enable row level security;
alter table profissionais enable row level security;
alter table profissionais_unidades enable row level security;
alter table procedimentos enable row level security;
alter table pacientes_espera enable row level security;
alter table vagas enable row level security;
alter table ofertas enable row level security;

drop policy if exists "auth_unidades" on unidades;
create policy "auth_unidades" on unidades for all to authenticated using (true) with check (true);

drop policy if exists "auth_profissionais" on profissionais;
create policy "auth_profissionais" on profissionais for all to authenticated using (true) with check (true);

drop policy if exists "auth_profissionais_unidades" on profissionais_unidades;
create policy "auth_profissionais_unidades" on profissionais_unidades for all to authenticated using (true) with check (true);

drop policy if exists "auth_procedimentos" on procedimentos;
create policy "auth_procedimentos" on procedimentos for all to authenticated using (true) with check (true);

drop policy if exists "auth_pacientes_espera" on pacientes_espera;
create policy "auth_pacientes_espera" on pacientes_espera for all to authenticated using (true) with check (true);

drop policy if exists "auth_vagas" on vagas;
create policy "auth_vagas" on vagas for all to authenticated using (true) with check (true);

drop policy if exists "auth_ofertas" on ofertas;
create policy "auth_ofertas" on ofertas for all to authenticated using (true) with check (true);
