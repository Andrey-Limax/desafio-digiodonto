import { describe, it, expect } from 'vitest';
import {
  priorizarCandidatos,
  ehCandidatoElegivel,
  obterTurno,
  obterDiaSemana,
  CONFIG_PADRAO,
} from './priorizacao';
import { PacienteEspera, Vaga, Oferta, Procedimento } from './types';

const procedimentosMock: Record<string, Procedimento> = {
  aval: { id: 'aval', nome: 'Avaliação', duracao_minutos: 30 },
  limp: { id: 'limp', nome: 'Limpeza', duracao_minutos: 60 },
  impl: { id: 'impl', nome: 'Avaliação Implante', duracao_minutos: 30 },
  orto: { id: 'orto', nome: 'Avaliação Ortodontia', duracao_minutos: 30 },
};

function criarPaciente(dados: Partial<PacienteEspera>): PacienteEspera {
  return {
    id: dados.id || 'p1',
    nome: dados.nome || 'Paciente Teste',
    telefone: dados.telefone || '81990000001',
    responsavel_nome: dados.responsavel_nome || null,
    procedimento_id: dados.procedimento_id || 'aval',
    procedimento: dados.procedimento || procedimentosMock[dados.procedimento_id || 'aval'],
    profissional_id: dados.profissional_id !== undefined ? dados.profissional_id : null,
    unidade_id: dados.unidade_id !== undefined ? dados.unidade_id : 'unidade-centro',
    dias_semana: dados.dias_semana || ['seg', 'ter', 'qua', 'qui', 'sex', 'sab'],
    periodos: dados.periodos || ['manha', 'tarde', 'noite'],
    a_partir_das: dados.a_partir_das || null,
    urgencia_dor: dados.urgencia_dor || false,
    observacoes: dados.observacoes || null,
    recusas_count: dados.recusas_count || 0,
    status: dados.status || 'aguardando',
    data_entrada: dados.data_entrada || '2026-06-01T10:00:00Z',
  };
}

function criarVaga(dados: Partial<Vaga> = {}): Vaga {
  return {
    id: dados.id || 'vaga-1',
    unidade_id: dados.unidade_id || 'unidade-centro',
    profissional_id: dados.profissional_id || 'prof-paula',
    data: dados.data || '2026-10-27',
    hora_inicio: dados.hora_inicio || '14:00',
    duracao_minutos: dados.duracao_minutos !== undefined ? dados.duracao_minutos : 30,
    status: dados.status || 'aberta',
  };
}

describe('Regra de Priorização - Encaixe v1', () => {
  describe('Cálculo de Turnos e Horários', () => {
    it('deve classificar os limites exatos de cada turno e horários fora', () => {
      expect(obterTurno('08:00')).toBe('manha');
      expect(obterTurno('11:59')).toBe('manha');

      expect(obterTurno('12:00')).toBe('tarde');
      expect(obterTurno('17:59')).toBe('tarde');

      expect(obterTurno('18:00')).toBe('noite');
      expect(obterTurno('19:59')).toBe('noite');

      expect(obterTurno('07:59')).toBeNull();
      expect(obterTurno('20:00')).toBeNull();
      expect(obterTurno('21:30')).toBeNull();
    });

    it('deve calcular o dia da semana local sem fuso horário UTC retroceder o dia', () => {
      expect(obterDiaSemana('2026-10-27')).toBe('ter');
      expect(obterDiaSemana('2026-10-28')).toBe('qua');
      expect(obterDiaSemana('2026-10-31')).toBe('sab');
    });
  });

  describe('Critérios de Elegibilidade (ehCandidatoElegivel)', () => {
    it('deve rejeitar paciente com status diferente de aguardando', () => {
      const vaga = criarVaga();
      const pAgendado = criarPaciente({ status: 'agendado' });
      const pDesistiu = criarPaciente({ status: 'desistiu' });
      const pInativo = criarPaciente({ status: 'inativo_recusas' });

      expect(ehCandidatoElegivel(pAgendado, vaga, [])).toBe(false);
      expect(ehCandidatoElegivel(pDesistiu, vaga, [])).toBe(false);
      expect(ehCandidatoElegivel(pInativo, vaga, [])).toBe(false);
    });

    it('deve rejeitar paciente que já atingiu 3 recusas', () => {
      const vaga = criarVaga();
      const p3Recusas = criarPaciente({ recusas_count: 3 });
      expect(ehCandidatoElegivel(p3Recusas, vaga, [])).toBe(false);
    });

    it('deve rejeitar quem já recebeu oferta para a mesma vaga', () => {
      const vaga = criarVaga({ id: 'vaga-10' });
      const paciente = criarPaciente({ id: 'p-10' });
      const ofertas: Oferta[] = [
        { id: 'of-1', vaga_id: 'vaga-10', paciente_id: 'p-10', resultado: 'aguardando' },
      ];

      expect(ehCandidatoElegivel(paciente, vaga, ofertas)).toBe(false);
    });

    it('deve filtrar compatibilidade de unidade (específica vs qualquer vs diferente)', () => {
      const vagaCentro = criarVaga({ unidade_id: 'unidade-centro' });

      const pCentro = criarPaciente({ unidade_id: 'unidade-centro' });
      const pQualquer = criarPaciente({ unidade_id: null });
      const pSul = criarPaciente({ unidade_id: 'unidade-sul' });

      expect(ehCandidatoElegivel(pCentro, vagaCentro, [])).toBe(true);
      expect(ehCandidatoElegivel(pQualquer, vagaCentro, [])).toBe(true);
      expect(ehCandidatoElegivel(pSul, vagaCentro, [])).toBe(false);
    });

    it('deve filtrar compatibilidade de profissional (específico vs qualquer vs diferente)', () => {
      const vagaPaula = criarVaga({ profissional_id: 'prof-paula' });

      const pPaula = criarPaciente({ profissional_id: 'prof-paula' });
      const pQualquer = criarPaciente({ profissional_id: null });
      const pCaio = criarPaciente({ profissional_id: 'prof-caio' });

      expect(ehCandidatoElegivel(pPaula, vagaPaula, [])).toBe(true);
      expect(ehCandidatoElegivel(pQualquer, vagaPaula, [])).toBe(true);
      expect(ehCandidatoElegivel(pCaio, vagaPaula, [])).toBe(false);
    });

    it('deve filtrar por dia da semana e turno', () => {
      const vagaTerTarde = criarVaga({ data: '2026-10-27', hora_inicio: '14:00' });

      const pCompativel = criarPaciente({
        dias_semana: ['ter', 'qui'],
        periodos: ['tarde'],
      });
      const pDiaIncompativel = criarPaciente({
        dias_semana: ['qua', 'sex'],
        periodos: ['tarde'],
      });
      const pTurnoIncompativel = criarPaciente({
        dias_semana: ['ter'],
        periodos: ['manha'],
      });

      expect(ehCandidatoElegivel(pCompativel, vagaTerTarde, [])).toBe(true);
      expect(ehCandidatoElegivel(pDiaIncompativel, vagaTerTarde, [])).toBe(false);
      expect(ehCandidatoElegivel(pTurnoIncompativel, vagaTerTarde, [])).toBe(false);
    });

    it('deve validar o horário mínimo a_partir_das', () => {
      const paciente = criarPaciente({ a_partir_das: '17:00' });

      const vaga1730 = criarVaga({ hora_inicio: '17:30' });
      const vaga1700 = criarVaga({ hora_inicio: '17:00' });
      const vaga1630 = criarVaga({ hora_inicio: '16:30' });

      expect(ehCandidatoElegivel(paciente, vaga1730, [])).toBe(true);
      expect(ehCandidatoElegivel(paciente, vaga1700, [])).toBe(true);
      expect(ehCandidatoElegivel(paciente, vaga1630, [])).toBe(false);
    });

    it('deve validar a duração da vaga', () => {
      const vaga30min = criarVaga({ duracao_minutos: 30 });
      const vaga60min = criarVaga({ duracao_minutos: 60 });

      const pAvaliacao30 = criarPaciente({ procedimento_id: 'aval' });
      const pLimpeza60 = criarPaciente({ procedimento_id: 'limp' });

      expect(ehCandidatoElegivel(pAvaliacao30, vaga30min, [], procedimentosMock)).toBe(true);
      expect(ehCandidatoElegivel(pLimpeza60, vaga30min, [], procedimentosMock)).toBe(false);

      expect(ehCandidatoElegivel(pAvaliacao30, vaga60min, [], procedimentosMock)).toBe(true);
      expect(ehCandidatoElegivel(pLimpeza60, vaga60min, [], procedimentosMock)).toBe(true);
    });
  });

  describe('Ordenação e Priorização de Candidatos (priorizarCandidatos)', () => {
    it('deve colocar paciente com dor na frente de paciente mais antigo', () => {
      const vaga = criarVaga();

      const pAntigo = criarPaciente({
        id: 'p-antigo',
        nome: 'Marcos',
        urgencia_dor: false,
        data_entrada: '2026-06-01T08:00:00Z',
      });

      const pDor = criarPaciente({
        id: 'p-dor',
        nome: 'Fernanda',
        urgencia_dor: true,
        data_entrada: '2026-10-26T08:00:00Z',
      });

      const resultado = priorizarCandidatos([pAntigo, pDor], vaga, [], procedimentosMock);

      expect(resultado).toHaveLength(2);
      expect(resultado[0].id).toBe('p-dor');
      expect(resultado[1].id).toBe('p-antigo');
    });

    it('deve ordenar por antiguidade quando nenhum tem dor', () => {
      const vaga = criarVaga();

      const p1 = criarPaciente({ id: 'p1', data_entrada: '2026-06-01T10:00:00Z' });
      const p2 = criarPaciente({ id: 'p2', data_entrada: '2026-07-01T10:00:00Z' });
      const p3 = criarPaciente({ id: 'p3', data_entrada: '2026-08-01T10:00:00Z' });

      const resultado = priorizarCandidatos([p3, p1, p2], vaga, [], procedimentosMock);

      expect(resultado.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
    });

    it('deve desempatar por id se a data de entrada for idêntica', () => {
      const vaga = criarVaga();

      const pA = criarPaciente({ id: 'p-10', data_entrada: '2026-07-01T10:00:00Z' });
      const pB = criarPaciente({ id: 'p-20', data_entrada: '2026-07-01T10:00:00Z' });

      const resultado = priorizarCandidatos([pB, pA], vaga, [], procedimentosMock);

      expect(resultado.map((p) => p.id)).toEqual(['p-10', 'p-20']);
    });

    it('deve respeitar a flag priorizarImplanteOrto quando ligada e quando desligada', () => {
      const vaga = criarVaga();

      const pAvaliacaoAntigo = criarPaciente({
        id: 'p-aval',
        procedimento_id: 'aval',
        urgencia_dor: false,
        data_entrada: '2026-06-01T10:00:00Z',
      });

      const pImplanteRecente = criarPaciente({
        id: 'p-impl',
        procedimento_id: 'impl',
        urgencia_dor: false,
        data_entrada: '2026-09-01T10:00:00Z',
      });

      const configDesligada = { ...CONFIG_PADRAO, priorizarImplanteOrto: false };
      const resultadoDesligada = priorizarCandidatos(
        [pAvaliacaoAntigo, pImplanteRecente],
        vaga,
        [],
        procedimentosMock,
        configDesligada
      );
      expect(resultadoDesligada[0].id).toBe('p-aval');
      expect(resultadoDesligada[1].id).toBe('p-impl');

      const configLigada = { ...CONFIG_PADRAO, priorizarImplanteOrto: true };
      const resultadoLigada = priorizarCandidatos(
        [pAvaliacaoAntigo, pImplanteRecente],
        vaga,
        [],
        procedimentosMock,
        configLigada
      );
      expect(resultadoLigada[0].id).toBe('p-impl');
      expect(resultadoLigada[1].id).toBe('p-aval');
    });
  });
});
