import { NextFunction, Request, Response } from 'express';
import { veiculoService } from '../services/veiculoService.js';

export const veiculoController = {
  async cadastrar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const veiculo = await veiculoService.cadastrar(req.body);
      res.status(201).json(veiculo);
    } catch (error) {
      next(error);
    }
  },

  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const apenasDisponiveis =
        req.query.disponivel === 'true' || req.query.apenasDisponiveis === 'true';
      const veiculos = await veiculoService.listar(apenasDisponiveis);
      res.status(200).json(veiculos);
    } catch (error) {
      next(error);
    }
  }
};
