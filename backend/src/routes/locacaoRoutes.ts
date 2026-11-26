import { Router } from 'express';
import { locacaoController } from '../controllers/locacaoController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const locacaoRoutes = Router();

locacaoRoutes.use(authMiddleware);
locacaoRoutes.post('/', locacaoController.registrar);
locacaoRoutes.get('/', locacaoController.listar);
locacaoRoutes.patch('/:id/finalizar', locacaoController.finalizar);

export { locacaoRoutes };
