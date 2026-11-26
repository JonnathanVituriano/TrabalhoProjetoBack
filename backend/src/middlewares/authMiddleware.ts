import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../errors/AppError.js';

interface TokenPayload {
  sub: number | string;
  email: string;
  nome: string;
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, 'Token de autenticação não informado.'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError(401, 'Token de autenticação inválido.'));
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    next(new AppError(500, 'Configuração de autenticação ausente no servidor.'));
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as TokenPayload;
    const usuarioId = Number(decoded.sub);

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      next(new AppError(401, 'Token de autenticação inválido.'));
      return;
    }

    req.usuario = {
      id: usuarioId,
      email: decoded.email,
      nome: decoded.nome
    };
    next();
  } catch {
    next(new AppError(401, 'Token de autenticação inválido ou expirado.'));
  }
}
