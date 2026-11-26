import { FormEvent, useState } from 'react';
import { authApi, extrairMensagemErro } from '../services/api';
import { LoginResponse } from '../types';

interface AuthFormProps {
  onAutenticado: (dados: LoginResponse) => void;
}

export function AuthForm({ onAutenticado }: AuthFormProps) {
  const [modo, setModo] = useState<'login' | 'cadastro'>('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErro(null);
    setSucesso(null);
    setCarregando(true);

    try {
      if (modo === 'cadastro') {
        await authApi.cadastrar({ nome, email, senha });
        setSucesso('Cadastro realizado com sucesso! Faça login para continuar.');
        setModo('login');
        setNome('');
        setSenha('');
      } else {
        const resposta = await authApi.login({ email, senha });
        onAutenticado(resposta);
      }
    } catch (error) {
      setErro(extrairMensagemErro(error, 'Não foi possível concluir a operação.'));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h2>Locadora de Veículos</h2>
        <p className="muted">
          {modo === 'login'
            ? 'Acesse sua conta para gerenciar veículos e locações.'
            : 'Crie sua conta para começar a alugar veículos.'}
        </p>

        <div className="auth-switch">
          <button
            type="button"
            className={modo === 'login' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setModo('login');
              setErro(null);
              setSucesso(null);
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={modo === 'cadastro' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setModo('cadastro');
              setErro(null);
              setSucesso(null);
            }}
          >
            Cadastro
          </button>
        </div>

        {erro && <div className="alert alert-error">{erro}</div>}
        {sucesso && <div className="alert alert-success">{sucesso}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          {modo === 'cadastro' && (
            <label className="field">
              <span>Nome completo</span>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Maria Silva"
                required
                minLength={2}
              />
            </label>
          )}

          <label className="field">
            <span>E-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@email.com"
              required
            />
          </label>

          <label className="field">
            <span>Senha</span>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              required
              minLength={6}
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={carregando}>
            {carregando ? 'Processando...' : modo === 'login' ? 'Entrar' : 'Cadastrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
