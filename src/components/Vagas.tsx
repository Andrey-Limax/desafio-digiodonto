import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Vaga, PacienteEspera, Oferta, Procedimento } from '../lib/types';
import { priorizarCandidatos, CONFIG_PADRAO } from '../lib/priorizacao';

interface VagasProps {
  procedimentos: Procedimento[];
  profissionais: { id: string; nome: string }[];
  unidades: { id: string; nome: string }[];
}

export const Vagas: React.FC<VagasProps> = ({
  procedimentos,
  profissionais,
  unidades,
}) => {
  const [vagas, setVagas] = useState<Vaga[]>([]);
  const [vagaSelecionada, setVagaSelecionada] = useState<Vaga | null>(null);
  const [pacientesAguardando, setPacientesAguardando] = useState<PacienteEspera[]>([]);
  const [ofertasDaVaga, setOfertasDaVaga] = useState<Oferta[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoAgendamento, setAvisoAgendamento] = useState(false);
  const [processandoOfertaId, setProcessandoOfertaId] = useState<string | null>(null);

  // campos da nova vaga
  const [unidadeId, setUnidadeId] = useState(unidades[0]?.id || '');
  const [profissionalId, setProfissionalId] = useState(profissionais[0]?.id || '');
  const [dataVaga, setDataVaga] = useState(new Date().toISOString().split('T')[0]);
  const [horaInicio, setHoraInicio] = useState('14:00');
  const [duracaoMinutos, setDuracaoMinutos] = useState(30);
  const [criandoVaga, setCriandoVaga] = useState(false);

  // mapa rapido de procedimentos
  const mapaProcedimentos = procedimentos.reduce((acc, proc) => {
    acc[proc.id] = proc;
    return acc;
  }, {} as Record<string, Procedimento>);

  // busca vagas
  const carregarVagas = async () => {
    try {
      const { data, error } = await supabase
        .from('vagas')
        .select('*')
        .order('data', { ascending: false })
        .order('hora_inicio', { ascending: true });

      if (!error && data) {
        setVagas(data);
        if (data.length > 0 && !vagaSelecionada) {
          selecionarVaga(data[0]);
        }
      }
    } catch {
      console.error('Erro ao carregar vagas.');
    }
  };

  // busca ofertas e pacientes
  const carregarDadosVaga = async (vaga: Vaga) => {
    setCarregando(true);
    setErro(null);

    try {
      const { data: ofertasData, error: ofertasError } = await supabase
        .from('ofertas')
        .select('*')
        .eq('vaga_id', vaga.id);

      if (ofertasError) throw ofertasError;
      setOfertasDaVaga(ofertasData || []);

      const { data: pacientesData, error: pacientesError } = await supabase
        .from('pacientes_espera')
        .select('*, procedimentos(*)')
        .eq('status', 'aguardando');

      if (pacientesError) throw pacientesError;

      const listaMapeada = (pacientesData || []).map((p: any) => ({
        ...p,
        procedimento: p.procedimentos,
      }));
      setPacientesAguardando(listaMapeada);
    } catch (err: any) {
      setErro(`Erro ao carregar dados da vaga: ${err.message}`);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarVagas();
  }, []);

  const selecionarVaga = (vaga: Vaga) => {
    setVagaSelecionada(vaga);
    setAvisoAgendamento(vaga.status === 'preenchida');
    carregarDadosVaga(vaga);
  };

  // cria nova vaga
  const handleCriarVaga = async (e: React.FormEvent) => {
    e.preventDefault();
    setCriandoVaga(true);
    setErro(null);
    setMensagemSucesso(null);

    try {
      const { data, error } = await supabase
        .from('vagas')
        .insert([
          {
            unidade_id: unidadeId,
            profissional_id: profissionalId,
            data: dataVaga,
            hora_inicio: horaInicio,
            duracao_minutos: duracaoMinutos,
            status: 'aberta',
          },
        ])
        .select();

      if (error) {
        setErro(`Erro ao criar vaga: ${error.message}`);
      } else if (data && data.length > 0) {
        setMensagemSucesso('Vaga registrada com sucesso!');
        await carregarVagas();
        selecionarVaga(data[0]);
      }
    } catch {
      setErro('Erro de conexão ao criar vaga.');
    } finally {
      setCriandoVaga(false);
    }
  };

  // envia oferta
  const handleOferecerVaga = async (paciente: PacienteEspera) => {
    if (!vagaSelecionada) return;

    // maximo 3 ofertas abertas
    const ofertasAbertas = ofertasDaVaga.filter((o) => o.resultado === 'aguardando');
    if (ofertasAbertas.length >= CONFIG_PADRAO.maxOfertasAbertas) {
      alert(
        `Limite de ${CONFIG_PADRAO.maxOfertasAbertas} ofertas simultâneas atingido para esta vaga. Aguarde a resposta ou registre o resultado dos contatos anteriores.`
      );
      return;
    }

    try {
      const { error } = await supabase.from('ofertas').insert([
        {
          vaga_id: vagaSelecionada.id,
          paciente_id: paciente.id,
          resultado: 'aguardando',
        },
      ]);

      if (error) {
        alert(`Erro ao registrar oferta: ${error.message}`);
      } else {
        await carregarDadosVaga(vagaSelecionada);
      }
    } catch {
      alert('Erro de conexão ao oferecer vaga.');
    }
  };

  // salva o resultado do contato
  const handleRegistrarResultado = async (
    oferta: Oferta,
    pacienteId: string,
    resultado: Oferta['resultado']
  ) => {
    if (!vagaSelecionada || processandoOfertaId) return;

    setProcessandoOfertaId(oferta.id);

    try {
      const agora = new Date().toISOString();

      if (resultado === 'aceitou') {
        // so fecha se ainda tava aberta
        const { data: vagaAtualizada, error: vagaError } = await supabase
          .from('vagas')
          .update({ status: 'preenchida' })
          .eq('id', vagaSelecionada.id)
          .eq('status', 'aberta')
          .select();

        if (vagaError || !vagaAtualizada || vagaAtualizada.length === 0) {
          alert('Esta vaga já foi preenchida ou não está mais aberta.');
          await carregarVagas();
          return;
        }

        // so atualiza se ainda tava aguardando
        const { data: ofertaAtualizada } = await supabase
          .from('ofertas')
          .update({ resultado: 'aceitou', respondido_em: agora })
          .eq('id', oferta.id)
          .eq('resultado', 'aguardando')
          .select();

        if (!ofertaAtualizada || ofertaAtualizada.length === 0) {
          await carregarDadosVaga(vagaSelecionada);
          return;
        }

        // marca paciente como agendado
        await supabase
          .from('pacientes_espera')
          .update({ status: 'agendado' })
          .eq('id', pacienteId);

        // cancela as outras ofertas abertas
        await supabase
          .from('ofertas')
          .update({ resultado: 'vaga_preenchida', respondido_em: agora })
          .eq('vaga_id', vagaSelecionada.id)
          .neq('id', oferta.id)
          .eq('resultado', 'aguardando');

        setAvisoAgendamento(true);
        setVagaSelecionada({ ...vagaSelecionada, status: 'preenchida' });
      } else if (resultado === 'recusou_horario') {
        await supabase
          .from('ofertas')
          .update({ resultado: 'recusou_horario', respondido_em: agora })
          .eq('id', oferta.id)
          .eq('resultado', 'aguardando');
      } else if (resultado === 'recusou_sem_motivo') {
        // trava se ja foi respondida pra nao duplicar falta
        const { data: ofertaAtualizada } = await supabase
          .from('ofertas')
          .update({ resultado: 'recusou_sem_motivo', respondido_em: agora })
          .eq('id', oferta.id)
          .eq('resultado', 'aguardando')
          .select();

        if (!ofertaAtualizada || ofertaAtualizada.length === 0) {
          await carregarDadosVaga(vagaSelecionada);
          return;
        }

        // incrementa falta
        const { data: pData } = await supabase
          .from('pacientes_espera')
          .select('recusas_count')
          .eq('id', pacienteId)
          .single();

        const novasRecusas = (pData?.recusas_count || 0) + 1;
        const novoStatus = novasRecusas >= CONFIG_PADRAO.maxRecusas ? 'inativo_recusas' : 'aguardando';

        await supabase
          .from('pacientes_espera')
          .update({ recusas_count: novasRecusas, status: novoStatus })
          .eq('id', pacienteId);
      } else if (resultado === 'nao_precisa_mais') {
        const { data: ofertaAtualizada } = await supabase
          .from('ofertas')
          .update({ resultado: 'nao_precisa_mais', respondido_em: agora })
          .eq('id', oferta.id)
          .eq('resultado', 'aguardando')
          .select();

        if (ofertaAtualizada && ofertaAtualizada.length > 0) {
          await supabase
            .from('pacientes_espera')
            .update({ status: 'desistiu' })
            .eq('id', pacienteId);
        }
      } else if (resultado === 'nao_respondeu') {
        await supabase
          .from('ofertas')
          .update({ resultado: 'nao_respondeu', respondido_em: agora })
          .eq('id', oferta.id)
          .eq('resultado', 'aguardando');
      }

      await carregarVagas();
      await carregarDadosVaga(vagaSelecionada);
    } catch (err: any) {
      alert(`Erro ao registrar resultado: ${err.message}`);
    } finally {
      setProcessandoOfertaId(null);
    }
  };

  // cancela vaga
  const handleCancelarVaga = async (vagaId: string) => {
    if (!confirm('Deseja realmente cancelar e remover esta vaga de encaixe?')) {
      return;
    }

    try {
      const { error } = await supabase.from('vagas').delete().eq('id', vagaId);
      if (error) {
        alert(`Erro ao cancelar vaga: ${error.message}`);
      } else {
        setVagaSelecionada(null);
        await carregarVagas();
      }
    } catch {
      alert('Erro de conexão ao cancelar vaga.');
    }
  };

  // priorizacao dos candidatos
  const candidatosPriorizados = vagaSelecionada
    ? priorizarCandidatos(
        pacientesAguardando,
        vagaSelecionada,
        ofertasDaVaga,
        mapaProcedimentos,
        CONFIG_PADRAO
      )
    : [];

  const getNomeProfissional = (id: string) =>
    profissionais.find((p) => p.id === id)?.nome || 'Não informado';

  const getNomeUnidade = (id: string) =>
    unidades.find((u) => u.id === id)?.nome || 'Não informada';

  return (
    <div>
      <div className="card">
        <div className="card-title">Registrar Vaga de Cancelamento</div>
        {mensagemSucesso && <div className="alert alert-success">{mensagemSucesso}</div>}
        {erro && <div className="alert alert-danger">{erro}</div>}

        <form onSubmit={handleCriarVaga}>
          <div className="form-grid">
            <div className="form-group">
              <label>Unidade *</label>
              <select
                className="form-control"
                value={unidadeId}
                onChange={(e) => setUnidadeId(e.target.value)}
                required
              >
                {unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Profissional *</label>
              <select
                className="form-control"
                value={profissionalId}
                onChange={(e) => setProfissionalId(e.target.value)}
                required
              >
                {profissionais.map((prof) => (
                  <option key={prof.id} value={prof.id}>
                    {prof.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Data *</label>
              <input
                type="date"
                className="form-control"
                value={dataVaga}
                onChange={(e) => setDataVaga(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Horário de Início *</label>
              <input
                type="time"
                className="form-control"
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Duração *</label>
              <select
                className="form-control"
                value={duracaoMinutos}
                onChange={(e) => setDuracaoMinutos(Number(e.target.value))}
                required
              >
                <option value={30}>30 minutos (Avaliação / Retorno)</option>
                <option value={60}>60 minutos (Limpeza ou Avaliação)</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={criandoVaga}>
            {criandoVaga ? 'Registrando...' : 'Registrar Vaga e Buscar Candidatos'}
          </button>
        </form>
      </div>

      <div className="vagas-layout">
        <div>
          <div className="card">
            <div className="card-title">Vagas Registradas ({vagas.length})</div>
            {vagas.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Nenhuma vaga registrada ainda.
              </p>
            ) : (
              vagas.map((vaga) => (
                <div
                  key={vaga.id}
                  className={`vaga-item ${vagaSelecionada?.id === vaga.id ? 'selected' : ''}`}
                  onClick={() => selecionarVaga(vaga)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <strong>{vaga.hora_inicio.slice(0, 5)} | {vaga.data.split('-').reverse().join('/')}</strong>
                    <span
                      className={`badge ${
                        vaga.status === 'aberta' ? 'badge-status-aberta' : 'badge-status-preenchida'
                      }`}
                    >
                      {vaga.status === 'aberta' ? 'Aberta' : 'Preenchida'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {getNomeProfissional(vaga.profissional_id)} ({getNomeUnidade(vaga.unidade_id)})
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    Duração: {vaga.duracao_minutos} min
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          {vagaSelecionada ? (
            <div className="card">
              <div className="card-title">
                <div>
                  <span>Candidatos para {vagaSelecionada.hora_inicio.slice(0, 5)} do dia {vagaSelecionada.data.split('-').reverse().join('/')}</span>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                    {getNomeProfissional(vagaSelecionada.profissional_id)} | Unidade {getNomeUnidade(vagaSelecionada.unidade_id)} ({vagaSelecionada.duracao_minutos} min)
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className={`badge ${vagaSelecionada.status === 'aberta' ? 'badge-status-aberta' : 'badge-status-preenchida'}`}>
                    Vaga {vagaSelecionada.status}
                  </span>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--danger)', borderColor: 'var(--border)' }}
                    onClick={() => handleCancelarVaga(vagaSelecionada.id)}
                    title="Excluir ou cancelar esta vaga"
                  >
                    Excluir Vaga
                  </button>
                </div>
              </div>

              {avisoAgendamento && (
                <div className="aviso-agendamento">
                  <strong>Atenção:</strong> O paciente aceitou o encaixe. 
                  <strong> Lance o agendamento no sistema oficial da clínica</strong> para garantir a vaga na agenda do profissional.
                </div>
              )}

              {ofertasDaVaga.length > 0 && (
                <div style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid var(--border)' }}>
                  <h4 style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                    Contatos Realizados para esta Vaga ({ofertasDaVaga.length})
                  </h4>

                  {ofertasDaVaga.map((oferta) => {
                    const pacienteOferta = pacientesAguardando.find((p) => p.id === oferta.paciente_id);
                    return (
                      <div
                        key={oferta.id}
                        style={{
                          backgroundColor: '#fff',
                          border: '1px solid var(--border)',
                          padding: '0.75rem',
                          borderRadius: '6px',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong>{pacienteOferta?.nome || 'Paciente'}</strong>{' '}
                            <code>{pacienteOferta?.telefone}</code>
                          </div>
                          <div>
                            <span className="badge" style={{ backgroundColor: '#e2e8f0' }}>
                              Status: <strong>{oferta.resultado}</strong>
                            </span>
                          </div>
                        </div>

                        {oferta.resultado === 'aguardando' && vagaSelecionada.status === 'aberta' && (
                          <div className="acoes-resultado">
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', width: '100%' }}>
                              Registrar resposta do contato:
                            </span>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => handleRegistrarResultado(oferta, oferta.paciente_id, 'aceitou')}
                              disabled={processandoOfertaId === oferta.id}
                            >
                              {processandoOfertaId === oferta.id ? 'Salvando...' : 'Aceitou Vaga'}
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleRegistrarResultado(oferta, oferta.paciente_id, 'recusou_horario')}
                              disabled={processandoOfertaId === oferta.id}
                            >
                              Recusou Horário
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleRegistrarResultado(oferta, oferta.paciente_id, 'recusou_sem_motivo')}
                              disabled={processandoOfertaId === oferta.id}
                            >
                              Recusou (+1 falta)
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleRegistrarResultado(oferta, oferta.paciente_id, 'nao_respondeu')}
                              disabled={processandoOfertaId === oferta.id}
                            >
                              Não Respondeu
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleRegistrarResultado(oferta, oferta.paciente_id, 'nao_precisa_mais')}
                              disabled={processandoOfertaId === oferta.id}
                            >
                              Não Quer Mais
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <h4 style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>
                Próximos Candidatos na Fila (Ordenados por Prioridade)
              </h4>

              {carregando ? (
                <p style={{ color: 'var(--text-muted)' }}>Buscando candidatos compatíveis...</p>
              ) : vagaSelecionada.status !== 'aberta' ? (
                <p style={{ color: 'var(--text-muted)' }}>Esta vaga já foi preenchida ou encerrada.</p>
              ) : candidatosPriorizados.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>
                  Nenhum paciente na fila de espera é compatível com os critérios desta vaga (unidade, profissional, dia, turno ou duração).
                </p>
              ) : (
                candidatosPriorizados.map((candidato, index) => (
                  <div
                    key={candidato.id}
                    className={`candidato-card ${candidato.urgencia_dor ? 'dor' : ''}`}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>#{index + 1}</span>
                        <strong>{candidato.nome}</strong>
                        {candidato.urgencia_dor && (
                          <span className="badge badge-dor">COM DOR</span>
                        )}
                        <span className="badge badge-recusas">
                          {candidato.recusas_count}/3 recusas
                        </span>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                        Tel: <strong>{candidato.telefone}</strong> {candidato.responsavel_nome && `(Resp: ${candidato.responsavel_nome})`} | Procedimento: <strong>{candidato.procedimento?.nome || 'Avaliação'}</strong>
                      </div>

                      {candidato.observacoes && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', marginTop: '0.2rem' }}>
                          Obs: {candidato.observacoes}
                        </div>
                      )}
                    </div>

                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleOferecerVaga(candidato)}
                    >
                      Chamar Paciente
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="card">
              <p style={{ color: 'var(--text-muted)' }}>Selecione uma vaga para visualizar os candidatos.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
