import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { PacienteEspera, Procedimento } from '../lib/types';
import { FormPaciente } from './FormPaciente';

interface ListaEsperaProps {
  procedimentos: Procedimento[];
  profissionais: { id: string; nome: string }[];
  unidades: { id: string; nome: string }[];
}

export const ListaEspera: React.FC<ListaEsperaProps> = ({
  procedimentos,
  profissionais,
  unidades,
}) => {
  const [pacientes, setPacientes] = useState<PacienteEspera[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [filtroProfissional, setFiltroProfissional] = useState<string>('');
  const [exibirFormulario, setExibirFormulario] = useState(false);

  // busca quem ta na fila
  const carregarPacientes = async () => {
    setCarregando(true);
    setErro(null);

    try {
      const { data, error } = await supabase
        .from('pacientes_espera')
        .select('*, procedimentos(*)')
        .eq('status', 'aguardando')
        .order('urgencia_dor', { ascending: false })
        .order('data_entrada', { ascending: true });

      if (error) {
        setErro(error.message);
      } else {
        const listaMapeada = (data || []).map((p: any) => ({
          ...p,
          procedimento: p.procedimentos,
        }));
        setPacientes(listaMapeada);
      }
    } catch {
      setErro('Erro ao buscar lista de espera.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarPacientes();
  }, []);

  // filtro pelo dentista
  const pacientesFiltrados = pacientes.filter((p) => {
    if (!filtroProfissional) return true;
    return p.profissional_id === filtroProfissional || p.profissional_id === null;
  });

  // dias de espera
  const calcularDiasEspera = (dataEntrada: string) => {
    const data = new Date(dataEntrada);
    const hoje = new Date();
    const diffTime = Math.abs(hoje.getTime() - data.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays === 0 ? 'Hoje' : `${diffDays}d atrás`;
  };

  const getNomeProfissional = (id: string | null) => {
    if (!id) return 'Qualquer';
    return profissionais.find((p) => p.id === id)?.nome || 'Qualquer';
  };

  const getNomeUnidade = (id: string | null) => {
    if (!id) return 'Qualquer';
    return unidades.find((u) => u.id === id)?.nome || 'Qualquer';
  };

  return (
    <div>
      <div className="card" style={{ padding: '1rem 1.5rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Filtrar por Profissional:</label>
            <select
              className="form-control"
              style={{ width: '220px' }}
              value={filtroProfissional}
              onChange={(e) => setFiltroProfissional(e.target.value)}
            >
              <option value="">Todos os profissionais</option>
              {profissionais.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {prof.nome}
                </option>
              ))}
            </select>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => setExibirFormulario(!exibirFormulario)}
          >
            {exibirFormulario ? 'Ocultar Formulário' : '+ Novo Paciente na Fila'}
          </button>
        </div>
      </div>

      {exibirFormulario && (
        <FormPaciente
          procedimentos={procedimentos}
          profissionais={profissionais}
          unidades={unidades}
          onPacienteCriado={() => {
            setExibirFormulario(false);
            carregarPacientes();
          }}
          onCancelar={() => setExibirFormulario(false)}
        />
      )}

      <div className="card">
        <div className="card-title">
          <span>Pacientes Aguardando Vaga ({pacientesFiltrados.length})</span>
          <button className="btn btn-secondary btn-sm" onClick={carregarPacientes}>
            Atualizar Lista
          </button>
        </div>

        {erro && <div className="alert alert-danger">{erro}</div>}

        {carregando ? (
          <p style={{ color: 'var(--text-muted)', padding: '1rem' }}>Carregando pacientes...</p>
        ) : pacientesFiltrados.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '1rem' }}>
            Nenhum paciente aguardando com os filtros selecionados.
          </p>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Prioridade</th>
                  <th>Paciente</th>
                  <th>Telefone / Contato</th>
                  <th>Procedimento</th>
                  <th>Preferências</th>
                  <th>Disponibilidade</th>
                  <th>Recusas</th>
                  <th>Fila</th>
                </tr>
              </thead>
              <tbody>
                {pacientesFiltrados.map((paciente) => (
                  <tr key={paciente.id}>
                    <td>
                      {paciente.urgencia_dor ? (
                        <span className="badge badge-dor">DOR / URGENTE</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Normal</span>
                      )}
                    </td>
                    <td>
                      <strong>{paciente.nome}</strong>
                      {paciente.responsavel_nome && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Resp: {paciente.responsavel_nome}
                        </div>
                      )}
                    </td>
                    <td>
                      <code>{paciente.telefone}</code>
                    </td>
                    <td>{paciente.procedimento?.nome || 'Avaliação'}</td>
                    <td style={{ fontSize: '0.8rem' }}>
                      <div>Dentista: <strong>{getNomeProfissional(paciente.profissional_id)}</strong></div>
                      <div>Unidade: <strong>{getNomeUnidade(paciente.unidade_id)}</strong></div>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      <div>Dias: {paciente.dias_semana.join(', ')}</div>
                      <div>Turnos: {paciente.periodos.join(', ')}</div>
                      {paciente.a_partir_das && (
                        <div>A partir das: {paciente.a_partir_das.slice(0, 5)}</div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge badge-recusas ${
                          paciente.recusas_count >= 2 ? 'danger' : ''
                        }`}
                      >
                        {paciente.recusas_count}/3
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {calcularDiasEspera(paciente.data_entrada)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
