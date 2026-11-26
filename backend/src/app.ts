import express from 'express';
import cors from 'cors';
import { authRoutes } from './routes/authRoutes.js';
import { veiculoRoutes } from './routes/veiculoRoutes.js';
import { locacaoRoutes } from './routes/locacaoRoutes.js';
import { errorMiddleware } from './middlewares/errorMiddleware.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/veiculos', veiculoRoutes);
app.use('/api/locacoes', locacaoRoutes);

app.use((_req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

app.use(errorMiddleware);

export { app };
