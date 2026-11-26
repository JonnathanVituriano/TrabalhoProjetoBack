import { NextFunction, Request, Response } from 'express';
import { authService } from '../services/authService.js';
import { AppError } from '../errors/AppError.js';

export const authController = {
  async registrar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const usuario = await authService.registrar(req.body);
      res.status(201).json(usuario);
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const resultado = await authService.login(req.body);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  },

  async perfil(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.usuario) {
        throw new AppError(401, 'Usuário não autenticado.');
      }
      const usuario = await authService.obterPerfil(req.usuario.id);
      res.status(200).json(usuario);
    } catch (error) {
      next(error);
    }
  }
};
