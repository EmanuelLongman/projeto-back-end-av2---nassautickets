import { Router } from 'express';
import * as c from '../controllers/atendimentoController.js';
import { exigirAutenticacao } from '../middlewares/autenticacao.js';

const router = Router();
router.use(exigirAutenticacao);
router.get('/status', c.status);
router.get('/guiches-disponiveis', c.guichesDisponiveis);
router.post('/sessao', c.abrirSessao);
router.delete('/sessao', c.fecharSessao);
router.post('/chamar', c.chamar);
router.post('/chamar-novamente', c.repetir);
router.post('/iniciar', c.iniciar);
router.post('/finalizar', c.finalizar);
router.post('/nao-compareceu', c.naoCompareceu);
export default router;
