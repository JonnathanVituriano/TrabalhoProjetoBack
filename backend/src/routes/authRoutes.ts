import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const authRoutes = Router();

authRoutes.post('/cadastro', authController.registrar);
authRoutes.post('/login', authController.login);
authRoutes.get('/me', authMiddleware, authController.perfil);

export { authRoutes };
