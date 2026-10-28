import { PacienteEspera, Vaga, Oferta, Procedimento, PriorizacaoConfig } from './types';

export const CONFIG_PADRAO: PriorizacaoConfig = {
  priorizarImplanteOrto: false, // se a diretoria aprovar, muda pra true
  maxOfertasAbertas: 3,
  maxRecusas: 3,
};

export function horaParaMinutos(horaStr: string): number {
  const [hora, minuto] = horaStr.split(':').map(Number);
  return hora * 60 + minuto;
}

export function obterDiaSemana(dataStr: string): 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | null {
  const partes = dataStr.split('-').map(Number);
  const ano = partes[0];
  const mes = partes[1];
  const dia = partes[2];

  // horario local pra nao voltar um dia por causa do fuso
  const data = new Date(ano, mes - 1, dia);

  const mapeamento: Record<number, 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab'> = {
    1: 'seg',
    2: 'ter',
    3: 'qua',
    4: 'qui',
    5: 'sex',
    6: 'sab',
  };

  return mapeamento[data.getDay()] || null;
}

export function obterTurno(horaStr: string): 'manha' | 'tarde' | 'noite' | null {
  const minutos = horaParaMinutos(horaStr);

  const inicioManha = 8 * 60;
  const fimManha = 11 * 60 + 59;

  const inicioTarde = 12 * 60;
  const fimTarde = 17 * 60 + 59;

  const inicioNoite = 18 * 60;
  const fimNoite = 19 * 60 + 59;

  if (minutos >= inicioManha && minutos <= fimManha) {
    return 'manha';
  }
  if (minutos >= inicioTarde && minutos <= fimTarde) {
    return 'tarde';
  }
  if (minutos >= inicioNoite && minutos <= fimNoite) {
    return 'noite';
  }

  return null;
}

export function ehImplanteOuOrtodontia(
  paciente: PacienteEspera,
  mapaProcedimentos?: Record<string, Procedimento>
): boolean {
  const nome = paciente.procedimento?.nome || mapaProcedimentos?.[paciente.procedimento_id]?.nome || '';
  const nomeMinusculo = nome.toLowerCase();
  return nomeMinusculo.includes('implante') || nomeMinusculo.includes('ortodontia');
}

export function ehCandidatoElegivel(
  paciente: PacienteEspera,
  vaga: Vaga,
  ofertasDaVaga: Oferta[],
  mapaProcedimentos?: Record<string, Procedimento>,
  config: PriorizacaoConfig = CONFIG_PADRAO
): boolean {
  if (paciente.status !== 'aguardando') {
    return false;
  }

  if (paciente.recusas_count >= config.maxRecusas) {
    return false;
  }

  const jaRecebeuOferta = ofertasDaVaga.some(
    (oferta) => oferta.paciente_id === paciente.id
  );
  if (jaRecebeuOferta) {
    return false;
  }

  if (paciente.unidade_id !== null && paciente.unidade_id !== vaga.unidade_id) {
    return false;
  }

  if (paciente.profissional_id !== null && paciente.profissional_id !== vaga.profissional_id) {
    return false;
  }

  const duracaoProcedimento =
    paciente.procedimento?.duracao_minutos ||
    mapaProcedimentos?.[paciente.procedimento_id]?.duracao_minutos ||
    30;

  if (duracaoProcedimento > vaga.duracao_minutos) {
    return false;
  }

  const diaSemanaVaga = obterDiaSemana(vaga.data);
  if (!diaSemanaVaga || !paciente.dias_semana.includes(diaSemanaVaga)) {
    return false;
  }

  const turnoVaga = obterTurno(vaga.hora_inicio);
  if (!turnoVaga || !paciente.periodos.includes(turnoVaga)) {
    return false;
  }

  if (paciente.a_partir_das) {
    const minutosInicioVaga = horaParaMinutos(vaga.hora_inicio);
    const minutosLimitePaciente = horaParaMinutos(paciente.a_partir_das);

    if (minutosInicioVaga < minutosLimitePaciente) {
      return false;
    }
  }

  return true;
}

export function compararPrioridade(
  a: PacienteEspera,
  b: PacienteEspera,
  mapaProcedimentos?: Record<string, Procedimento>,
  config: PriorizacaoConfig = CONFIG_PADRAO
): number {
  if (a.urgencia_dor && !b.urgencia_dor) {
    return -1;
  }
  if (!a.urgencia_dor && b.urgencia_dor) {
    return 1;
  }

  if (config.priorizarImplanteOrto) {
    const aComercial = ehImplanteOuOrtodontia(a, mapaProcedimentos);
    const bComercial = ehImplanteOuOrtodontia(b, mapaProcedimentos);

    if (aComercial && !bComercial) {
      return -1;
    }
    if (!aComercial && bComercial) {
      return 1;
    }
  }

  const tempoA = new Date(a.data_entrada).getTime();
  const tempoB = new Date(b.data_entrada).getTime();

  if (tempoA !== tempoB) {
    return tempoA - tempoB;
  }

  return a.id.localeCompare(b.id);
}

export function priorizarCandidatos(
  pacientes: PacienteEspera[],
  vaga: Vaga,
  ofertasDaVaga: Oferta[] = [],
  mapaProcedimentos?: Record<string, Procedimento>,
  config: PriorizacaoConfig = CONFIG_PADRAO
): PacienteEspera[] {
  return pacientes
    .filter((paciente) =>
      ehCandidatoElegivel(paciente, vaga, ofertasDaVaga, mapaProcedimentos, config)
    )
    .sort((a, b) => compararPrioridade(a, b, mapaProcedimentos, config));
}
