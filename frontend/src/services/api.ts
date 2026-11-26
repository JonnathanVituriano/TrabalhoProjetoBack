import axios from 'axios';
import { Locacao, LoginResponse, Usuario, Veiculo } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const TOKEN_STORAGE_KEY = 'locadora_token';

export const api = axios.create({
  baseURL: API_URL
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extrairMensagemErro(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { erro?: string } | undefined;
    if (data?.erro) {
      return data.erro;
    }
  }
  return fallback;
}

export const authApi = {
  async cadastrar(dados: { nome: string; email: string; senha: string }): Promise<Usuario> {
    const { data } = await api.post<Usuario>('/auth/cadastro', dados);
    return data;
  },

  async login(dados: { email: string; senha: string }): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', dados);
    return data;
  },

  async perfil(): Promise<Usuario> {
    const { data } = await api.get<Usuario>('/auth/me');
    return data;
  }
};

export const veiculosApi = {
  async listar(apenasDisponiveis = false): Promise<Veiculo[]> {
    const params = apenasDisponiveis ? { disponivel: 'true' } : undefined;
    const { data } = await api.get<Veiculo[]>('/veiculos', { params });
    return data;
  },

  async cadastrar(dados: {
    marca: string;
    modelo: string;
    placa: string;
    ano: number;
    valorDiaria: number;
  }): Promise<Veiculo> {
    const { data } = await api.post<Veiculo>('/veiculos', dados);
    return data;
  }
};

export const locacoesApi = {
  async listar(): Promise<Locacao[]> {
    const { data } = await api.get<Locacao[]>('/locacoes');
    return data;
  },

  async registrar(dados: {
    veiculoId: number;
    dataInicio: string;
    dataPrevistaDevolucao: string;
  }): Promise<Locacao> {
    const { data } = await api.post<Locacao>('/locacoes', dados);
    return data;
  },

  async finalizar(locacaoId: number): Promise<Locacao> {
    const { data } = await api.patch<Locacao>(`/locacoes/${locacaoId}/finalizar`);
    return data;
  }
};
