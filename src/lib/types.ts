export interface Procedimento {
  id: string;
  nome: string;
  duracao_minutos: number;
}

export interface PacienteEspera {
  id: string;
  nome: string;
  telefone: string;
  responsavel_nome: string | null;
  procedimento_id: string;
  procedimento?: Procedimento;
  profissional_id: string | null;
  unidade_id: string | null;
  dias_semana: ('seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab')[];
  periodos: ('manha' | 'tarde' | 'noite')[];
  a_partir_das: string | null;
  urgencia_dor: boolean;
  observacoes: string | null;
  recusas_count: number;
  status: 'aguardando' | 'agendado' | 'inativo_recusas' | 'desistiu';
  data_entrada: string;
}

export interface Vaga {
  id: string;
  unidade_id: string;
  profissional_id: string;
  data: string; // formato YYYY-MM-DD
  hora_inicio: string; // formato HH:mm ou HH:mm:ss
  duracao_minutos: number;
  status: 'aberta' | 'preenchida' | 'cancelada';
}

export interface Oferta {
  id: string;
  vaga_id: string;
  paciente_id: string;
  resultado:
    | 'aguardando'
    | 'aceitou'
    | 'recusou_horario'
    | 'recusou_sem_motivo'
    | 'nao_precisa_mais'
    | 'nao_respondeu'
    | 'vaga_preenchida';
  created_at?: string;
  respondido_em?: string | null;
}

export interface PriorizacaoConfig {
  priorizarImplanteOrto: boolean;
  maxOfertasAbertas: number;
  maxRecusas: number;
}
