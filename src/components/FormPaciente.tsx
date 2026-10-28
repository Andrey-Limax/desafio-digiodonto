import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Procedimento } from '../lib/types';

interface FormPacienteProps {
  procedimentos: Procedimento[];
  profissionais: { id: string; nome: string }[];
  unidades: { id: string; nome: string }[];
  onPacienteCriado: () => void;
  onCancelar: () => void;
}

export const FormPaciente: React.FC<FormPacienteProps> = ({
  procedimentos,
  profissionais,
  unidades,
  onPacienteCriado,
  onCancelar,
}) => {
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [ehMenor, setEhMenor] = useState(false);
  const [responsavelNome, setResponsavelNome] = useState('');
  const [procedimentoId, setProcedimentoId] = useState(procedimentos[0]?.id || '');
  const [profissionalId, setProfissionalId] = useState<string>('');
  const [unidadeId, setUnidadeId] = useState<string>('');
  const [diasSemana, setDiasSemana] = useState<string[]>(['seg', 'ter', 'qua', 'qui', 'sex']);
  const [periodos, setPeriodos] = useState<string[]>(['manha', 'tarde']);
  const [aPartirDas, setAPartirDas] = useState('');
  const [urgenciaDor, setUrgenciaDor] = useState(false);
  const [observacoes, setObservacoes] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const toggleDia = (dia: string) => {
    setDiasSemana((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]
    );
  };

  const togglePeriodo = (periodo: string) => {
    setPeriodos((prev) =>
      prev.includes(periodo) ? prev.filter((p) => p !== periodo) : [...prev, periodo]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    // validacoes
    const telefoneLimpo = telefone.replace(/\D/g, '');
    if (telefoneLimpo.length < 10 || telefoneLimpo.length > 11) {
      setErro('Informe um telefone válido com DDD (10 ou 11 dígitos, apenas números).');
      return;
    }

    if (ehMenor && !responsavelNome.trim()) {
      setErro('Para pacientes menores de idade, o nome do responsável é obrigatório.');
      return;
    }

    if (diasSemana.length === 0) {
      setErro('Selecione pelo menos um dia da semana disponível.');
      return;
    }

    if (periodos.length === 0) {
      setErro('Selecione pelo menos um período disponível.');
      return;
    }

    setSalvando(true);

    try {
      const { error } = await supabase.from('pacientes_espera').insert([
        {
          nome: nome.trim(),
          telefone: telefoneLimpo,
          responsavel_nome: ehMenor ? responsavelNome.trim() : null,
          procedimento_id: procedimentoId,
          profissional_id: profissionalId || null,
          unidade_id: unidadeId || null,
          dias_semana: diasSemana,
          periodos: periodos,
          a_partir_das: aPartirDas || null,
          urgencia_dor: urgenciaDor,
          observacoes: observacoes.trim() || null,
          status: 'aguardando',
          recusas_count: 0,
        },
      ]);

      if (error) {
        if (error.message.includes('idx_pacientes_telefone_aguardando')) {
          setErro('Já existe um paciente aguardando com este mesmo número de telefone.');
        } else {
          setErro(`Erro ao cadastrar paciente: ${error.message}`);
        }
      } else {
        onPacienteCriado();
      }
    } catch {
      setErro('Erro de conexão ao salvar paciente.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="card" style={{ border: '2px solid var(--primary)', backgroundColor: '#fafcff' }}>
      <div className="card-title">
        <span>Novo Paciente na Lista de Espera</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onCancelar}>
          Fechar
        </button>
      </div>

      {erro && <div className="alert alert-danger">{erro}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>Nome do Paciente *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Ex: João da Silva"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Telefone (com DDD, apenas dígitos) *</label>
            <input
              type="tel"
              className="form-control"
              placeholder="Ex: 81999998888"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Procedimento Desejado *</label>
            <select
              className="form-control"
              value={procedimentoId}
              onChange={(e) => setProcedimentoId(e.target.value)}
              required
            >
              {procedimentos.map((proc) => (
                <option key={proc.id} value={proc.id}>
                  {proc.nome} ({proc.duracao_minutos} min)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Profissional Preferido</label>
            <select
              className="form-control"
              value={profissionalId}
              onChange={(e) => setProfissionalId(e.target.value)}
            >
              <option value="">Qualquer profissional</option>
              {profissionais.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {prof.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Unidade de Atendimento</label>
            <select
              className="form-control"
              value={unidadeId}
              onChange={(e) => setUnidadeId(e.target.value)}
            >
              <option value="">Qualquer unidade</option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Horário Mínimo (Opcional)</label>
            <input
              type="time"
              className="form-control"
              value={aPartirDas}
              onChange={(e) => setAPartirDas(e.target.value)}
            />
          </div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="checkbox-label" style={{ marginBottom: '0.5rem' }}>
            <input
              type="checkbox"
              checked={ehMenor}
              onChange={(e) => setEhMenor(e.target.checked)}
            />
            <span>Paciente é menor de idade (requer responsável)</span>
          </label>

          {ehMenor && (
            <div className="form-group" style={{ maxWidth: '400px', marginTop: '0.5rem' }}>
              <label>Nome do Responsável *</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ex: Maria (mãe)"
                value={responsavelNome}
                onChange={(e) => setResponsavelNome(e.target.value)}
                required={ehMenor}
              />
            </div>
          )}
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Dias Disponíveis *</label>
          <div className="checkbox-group">
            {[
              { id: 'seg', label: 'Seg' },
              { id: 'ter', label: 'Ter' },
              { id: 'qua', label: 'Qua' },
              { id: 'qui', label: 'Qui' },
              { id: 'sex', label: 'Sex' },
              { id: 'sab', label: 'Sáb' },
            ].map((dia) => (
              <label key={dia.id} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={diasSemana.includes(dia.id)}
                  onChange={() => toggleDia(dia.id)}
                />
                <span>{dia.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Turnos Disponíveis *</label>
          <div className="checkbox-group">
            {[
              { id: 'manha', label: 'Manhã (08h às 12h)' },
              { id: 'tarde', label: 'Tarde (12h às 18h)' },
              { id: 'noite', label: 'Noite (18h às 20h)' },
            ].map((turno) => (
              <label key={turno.id} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={periodos.includes(turno.id)}
                  onChange={() => togglePeriodo(turno.id)}
                />
                <span>{turno.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label className="checkbox-label" style={{ color: 'var(--danger)', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={urgenciaDor}
              onChange={(e) => setUrgenciaDor(e.target.checked)}
            />
            <span>Paciente relatou DOR ou urgência aguda (prioridade máxima na fila)</span>
          </label>
        </div>

        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
          <label>Observações</label>
          <input
            type="text"
            className="form-control"
            placeholder="Anotações gerais de contato (não registrar informações clínicas ou prontuário)"
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
          />
          <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>
            Proteção de dados: Não anote dados médicos ou clínicos neste campo.
          </small>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="submit" className="btn btn-primary" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Cadastrar na Lista de Espera'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
};
