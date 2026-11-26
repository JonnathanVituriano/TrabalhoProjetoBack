import { Router } from 'express';
import { veiculoController } from '../controllers/veiculoController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const veiculoRoutes = Router();

veiculoRoutes.use(authMiddleware);
veiculoRoutes.post('/', veiculoController.cadastrar);
veiculoRoutes.get('/', veiculoController.listar);

export { veiculoRoutes };
