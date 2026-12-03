import { Router } from 'express';
import { exigirAutenticacao, exigirGestor } from '../middlewares/autenticacao.js';
import { auditarAcessoRelatorio } from '../middlewares/auditarAcesso.js';
import { relatorioAuditoria, relatorioDesempenho, relatorioDetalhado, resumoRelatorio } from '../services/relatorioService.js';

const router = Router();
router.use(exigirAutenticacao, exigirGestor, auditarAcessoRelatorio);
router.get('/resumo', async (req, res) => res.json(await resumoRelatorio(req.query.periodo ?? 'diario', req.query.data ?? new Date())));
router.get('/detalhado', async (req, res) => res.json({ senhas: await relatorioDetalhado(req.query.inicio, req.query.fim) }));
router.get('/auditoria', async (req, res) => res.json({ auditoria: await relatorioAuditoria(req.query.inicio, req.query.fim) }));
router.get('/desempenho', async (req, res) => res.json(await relatorioDesempenho(req.query.inicio, req.query.fim)));
export default router;
