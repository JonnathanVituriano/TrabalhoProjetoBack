import { useCallback, useEffect, useState } from 'react';
import {
  authApi,
  extrairMensagemErro,
  locacoesApi,
  TOKEN_STORAGE_KEY,
  veiculosApi
} from './services/api';
import { Locacao, LoginResponse, Usuario, Veiculo } from './types';
import { AuthForm } from './components/AuthForm';
import { Navbar } from './components/Navbar';
import { VeiculoForm } from './components/VeiculoForm';
import { VeiculoList } from './components/VeiculoList';
import { LocacaoForm } from './components/LocacaoForm';
import { LocacaoList } from './components/LocacaoList';

export function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<'veiculos' | 'locacoes'>('veiculos');

  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [veiculosDisponiveis, setVeiculosDisponiveis] = useState<Veiculo[]>([]);
  const [apenasDisponiveis, setApenasDisponiveis] = useState(false);
  const [carregandoVeiculos, setCarregandoVeiculos] = useState(false);

  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [carregandoLocacoes, setCarregandoLocacoes] = useState(false);
  const [veiculoSelecionadoId, setVeiculoSelecionadoId] = useState<number | null>(null);
  const [erroGlobal, setErroGlobal] = useState<string | null>(null);

  const carregarVeiculos = useCallback(async (filtrarDisponiveis: boolean) => {
    setCarregandoVeiculos(true);
    try {
      const [listaFiltrada, listaDisponiveis] = await Promise.all([
        veiculosApi.listar(filtrarDisponiveis),
        veiculosApi.listar(true)
      ]);
      setVeiculos(listaFiltrada);
      setVeiculosDisponiveis(listaDisponiveis);
    } catch (error) {
      setErroGlobal(extrairMensagemErro(error, 'Erro ao carregar veículos.'));
    } finally {
      setCarregandoVeiculos(false);
    }
  }, []);

  const carregarLocacoes = useCallback(async () => {
    setCarregandoLocacoes(true);
    try {
      const lista = await locacoesApi.listar();
      setLocacoes(lista);
    } catch (error) {
      setErroGlobal(extrairMensagemErro(error, 'Erro ao carregar locações.'));
    } finally {
      setCarregandoLocacoes(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setVerificandoSessao(false);
      return;
    }

    authApi
      .perfil()
      .then((perfil) => {
        setUsuario(perfil);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      })
      .finally(() => {
        setVerificandoSessao(false);
      });
  }, []);

  useEffect(() => {
    if (!usuario) {
      return;
    }
    setErroGlobal(null);
    void carregarVeiculos(apenasDisponiveis);
    void carregarLocacoes();
  }, [usuario, apenasDisponiveis, carregarVeiculos, carregarLocacoes]);

  function handleAutenticado(dados: LoginResponse) {
    localStorage.setItem(TOKEN_STORAGE_KEY, dados.token);
    setUsuario(dados.usuario);
    setAbaAtiva('veiculos');
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUsuario(null);
    setVeiculos([]);
    setVeiculosDisponiveis([]);
    setLocacoes([]);
    setVeiculoSelecionadoId(null);
    setErroGlobal(null);
  }

  function handleSelecionarParaLocacao(veiculoId: number) {
    setVeiculoSelecionadoId(veiculoId);
    setAbaAtiva('locacoes');
  }

  async function handleAtualizarTudo() {
    await Promise.all([carregarVeiculos(apenasDisponiveis), carregarLocacoes()]);
  }

  if (verificandoSessao) {
    return (
      <div className="loading-screen">
        <p>Verificando sessão...</p>
      </div>
    );
  }

  if (!usuario) {
    return <AuthForm onAutenticado={handleAutenticado} />;
  }

  return (
    <div className="app-shell">
      <Navbar
        usuario={usuario}
        abaAtiva={abaAtiva}
        onTrocarAba={setAbaAtiva}
        onLogout={handleLogout}
      />

      <main className="container">
        {erroGlobal && <div className="alert alert-error">{erroGlobal}</div>}

        {abaAtiva === 'veiculos' ? (
          <div className="page-stack">
            <VeiculoForm onVeiculoCadastrado={() => carregarVeiculos(apenasDisponiveis)} />
            <VeiculoList
              veiculos={veiculos}
              apenasDisponiveis={apenasDisponiveis}
              carregando={carregandoVeiculos}
              onAlterarFiltro={setApenasDisponiveis}
              onSelecionarParaLocacao={handleSelecionarParaLocacao}
            />
          </div>
        ) : (
          <div className="page-stack">
            <LocacaoForm
              veiculosDisponiveis={veiculosDisponiveis}
              veiculoSelecionadoId={veiculoSelecionadoId}
              onLocacaoRegistrada={handleAtualizarTudo}
            />
            <LocacaoList
              locacoes={locacoes}
              carregando={carregandoLocacoes}
              onLocacaoFinalizada={handleAtualizarTudo}
            />
          </div>
        )}
      </main>
    </div>
  );
}
