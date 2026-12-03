import { Router } from 'express';
import { login, logout, me, refresh } from '../controllers/authController.js';
import { exigirAutenticacao } from '../middlewares/autenticacao.js';

const router = Router();
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', exigirAutenticacao, me);
export default router;
