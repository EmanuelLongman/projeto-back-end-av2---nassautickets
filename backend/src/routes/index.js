import { Router } from 'express';
import pool from '../config/db.js';
import { emitir, painel } from '../controllers/senhaController.js';
import authRoutes from './authRoutes.js';
import atendimentoRoutes from './atendimentoRoutes.js';
import gestaoRoutes from './gestaoRoutes.js';
import relatorioRoutes from './relatorioRoutes.js';

const router = Router();
router.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', banco: 'ok', horario: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'degradado', banco: 'indisponivel' });
  }
});
router.use('/auth', authRoutes);
router.post('/senhas', emitir);
router.get('/painel', painel);
router.use('/atendente', atendimentoRoutes);
router.use('/gestao', gestaoRoutes);
router.use('/relatorios', relatorioRoutes);
export default router;
