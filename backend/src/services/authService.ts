import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../errors/AppError.js';

interface RegistrarInput {
  nome?: unknown;
  email?: unknown;
  senha?: unknown;
}

interface LoginInput {
  email?: unknown;
  senha?: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const authService = {
  async registrar(input: RegistrarInput) {
    if (typeof input.nome !== 'string' || input.nome.trim().length < 2) {
      throw new AppError(400, 'Nome é obrigatório e deve ter pelo menos 2 caracteres.');
    }

    if (typeof input.email !== 'string' || !EMAIL_REGEX.test(input.email.trim())) {
      throw new AppError(400, 'E-mail inválido.');
    }

    if (typeof input.senha !== 'string' || input.senha.length < 6) {
      throw new AppError(400, 'Senha deve ter pelo menos 6 caracteres.');
    }

    const nome = input.nome.trim();
    const email = input.email.trim().toLowerCase();

    const existente = await prisma.usuario.findUnique({
      where: { email },
      select: { id: true }
    });

    if (existente) {
      throw new AppError(409, 'E-mail já cadastrado.');
    }

    const senhaHash = await bcrypt.hash(input.senha, 10);

    const usuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha: senhaHash
      },
      select: {
        id: true,
        nome: true,
        email: true,
        dataCadastro: true
      }
    });

    return usuario;
  },

  async login(input: LoginInput) {
    if (typeof input.email !== 'string' || typeof input.senha !== 'string') {
      throw new AppError(400, 'E-mail e senha são obrigatórios.');
    }

    const email = input.email.trim().toLowerCase();
    const senha = input.senha;

    if (!email || !senha) {
      throw new AppError(400, 'E-mail e senha são obrigatórios.');
    }

    const usuario = await prisma.usuario.findUnique({
      where: { email }
    });

    if (!usuario) {
      throw new AppError(401, 'Credenciais inválidas.');
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      throw new AppError(401, 'Credenciais inválidas.');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new AppError(500, 'Configuração de autenticação ausente no servidor.');
    }

    const expiresIn = (process.env.JWT_EXPIRES_IN || '1d') as jwt.SignOptions['expiresIn'];
    const token = jwt.sign(
      {
        sub: usuario.id,
        email: usuario.email,
        nome: usuario.nome
      },
      secret,
      { expiresIn }
    );

    return {
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        dataCadastro: usuario.dataCadastro
      }
    };
  },

  async obterPerfil(usuarioId: number) {
    const usuario = await prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: {
        id: true,
        nome: true,
        email: true,
        dataCadastro: true
      }
    });

    if (!usuario) {
      throw new AppError(404, 'Usuário não encontrado.');
    }

    return usuario;
  }
};
