import { Router } from 'express';
import { exigirAutenticacao, exigirGestor } from '../middlewares/autenticacao.js';
import {
  atualizarGuiche, atualizarUsuario, criarGuiche, criarUsuario, desidentificarUsuario,
  listarGuiches, listarUsuarios,
} from '../services/gestaoService.js';

const router = Router();
router.use(exigirAutenticacao, exigirGestor);
router.get('/usuarios', async (_req, res) => res.json({ usuarios: await listarUsuarios() }));
router.post('/usuarios', async (req, res) => res.status(201).json({ usuario: await criarUsuario(req.body ?? {}, req.usuario.id) }));
router.patch('/usuarios/:id', async (req, res) => {
  if (req.body?.desidentificar === true) return res.json(await desidentificarUsuario(req.params.id, req.usuario.id));
  return res.json(await atualizarUsuario(req.params.id, req.body ?? {}, req.usuario.id));
});
router.get('/guiches', async (_req, res) => res.json({ guiches: await listarGuiches() }));
router.post('/guiches', async (req, res) => res.status(201).json({ guiche: await criarGuiche(req.body?.numero, req.usuario.id) }));
router.patch('/guiches/:id', async (req, res) => res.json(await atualizarGuiche(req.params.id, req.body ?? {}, req.usuario.id)));
export default router;
