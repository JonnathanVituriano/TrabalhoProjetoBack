export interface Usuario {
  id: number;
  nome: string;
  email: string;
  dataCadastro: string;
}

export interface Veiculo {
  id: number;
  marca: string;
  modelo: string;
  placa: string;
  ano: number;
  valorDiaria: number;
  disponivel: boolean;
}

export type StatusLocacao = 'ATIVA' | 'FINALIZADA';

export interface Locacao {
  id: number;
  usuarioId: number;
  veiculoId: number;
  dataInicio: string;
  dataPrevistaDevolucao: string;
  dataEfetivaDevolucao: string | null;
  valorTotal: number;
  status: StatusLocacao;
  veiculo: Veiculo;
}

export interface LoginResponse {
  token: string;
  usuario: Usuario;
}
