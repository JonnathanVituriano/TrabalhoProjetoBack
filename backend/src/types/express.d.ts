export interface UsuarioAutenticado {
  id: number;
  email: string;
  nome: string;
}

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}
