import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { Login } from './components/Login';
import { ListaEspera } from './components/ListaEspera';
import { Vagas } from './components/Vagas';
import { Procedimento } from './lib/types';
import './styles/app.css';

export function App() {
  const [sessao, setSessao] = useState<any>(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<'lista' | 'vagas'>('lista');

  // Modo escuro persistido no localStorage
  const [modoEscuro, setModoEscuro] = useState(() => {
    return localStorage.getItem('tema_odonto') === 'dark';
  });

  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [profissionais, setProfissionais] = useState<{ id: string; nome: string }[]>([]);
  const [unidades, setUnidades] = useState<{ id: string; nome: string }[]>([]);

  // Aplica o atributo de tema no elemento HTML raiz
  useEffect(() => {
    if (modoEscuro) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('tema_odonto', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('tema_odonto', 'light');
    }
  }, [modoEscuro]);

  // Verifica sessão do Supabase ao iniciar
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessao(session);
      setCarregandoSessao(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessao(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Carrega dados base (unidades, profissionais, procedimentos)
  useEffect(() => {
    if (!sessao) return;

    const carregarDadosAuxiliares = async () => {
      try {
        const [resProc, resProf, resUnid] = await Promise.all([
          supabase.from('procedimentos').select('*').order('nome'),
          supabase.from('profissionais').select('*').order('nome'),
          supabase.from('unidades').select('*').order('nome'),
        ]);

        if (resProc.data) setProcedimentos(resProc.data);
        if (resProf.data) setProfissionais(resProf.data);
        if (resUnid.data) setUnidades(resUnid.data);
      } catch (err) {
        console.error('Erro ao carregar dados base:', err);
      }
    };

    carregarDadosAuxiliares();
  }, [sessao]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (carregandoSessao) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Carregando sistema...
      </div>
    );
  }

  // Se não estiver logado, exibe tela de login
  if (!sessao) {
    return <Login onLoginSuccess={() => {}} />;
  }

  return (
    <div>
      {/* Cabeçalho */}
      <header className="app-header">
        <div>
          <div className="brand-title">Encaixe</div>
          <div className="brand-subtitle">Rede Odonto Aurora | Gestão de Lista de Espera</div>
        </div>

        <div className="header-user">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setModoEscuro(!modoEscuro)}
            title="Alternar entre modo claro e escuro"
          >
            {modoEscuro ? 'Tema Claro' : 'Tema Escuro'}
          </button>
          <span>Recepção: <strong>{sessao.user.email}</strong></span>
          <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </header>

      {/* Navegação entre as duas abas principais */}
      <nav className="tabs-nav">
        <button
          className={`tab-btn ${abaAtiva === 'lista' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('lista')}
        >
          Lista de Espera (Fila)
        </button>
        <button
          className={`tab-btn ${abaAtiva === 'vagas' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('vagas')}
        >
          Vagas de Encaixe e Candidatos
        </button>
      </nav>

      {/* Conteúdo da Aba */}
      <main className="main-container">
        {abaAtiva === 'lista' ? (
          <ListaEspera
            procedimentos={procedimentos}
            profissionais={profissionais}
            unidades={unidades}
          />
        ) : (
          <Vagas
            procedimentos={procedimentos}
            profissionais={profissionais}
            unidades={unidades}
          />
        )}
      </main>
    </div>
  );
}

export default App;
