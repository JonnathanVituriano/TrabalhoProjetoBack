import { NextFunction, Request, Response } from 'express';
import { locacaoService } from '../services/locacaoService.js';
import { AppError } from '../errors/AppError.js';

export const locacaoController = {
  async registrar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.usuario) {
        throw new AppError(401, 'Usuário não autenticado.');
      }
      const locacao = await locacaoService.registrar({
        usuarioId: req.usuario.id,
        veiculoId: req.body?.veiculoId,
        dataInicio: req.body?.dataInicio,
        dataPrevistaDevolucao: req.body?.dataPrevistaDevolucao
      });
      res.status(201).json(locacao);
    } catch (error) {
      next(error);
    }
  },

  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.usuario) {
        throw new AppError(401, 'Usuário não autenticado.');
      }
      const locacoes = await locacaoService.listarPorUsuario(req.usuario.id);
      res.status(200).json(locacoes);
    } catch (error) {
      next(error);
    }
  },

  async finalizar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.usuario) {
        throw new AppError(401, 'Usuário não autenticado.');
      }
      const locacaoId = Number(req.params.id);
      const locacao = await locacaoService.finalizar({
        locacaoId,
        usuarioId: req.usuario.id
      });
      res.status(200).json(locacao);
    } catch (error) {
      next(error);
    }
  }
};
