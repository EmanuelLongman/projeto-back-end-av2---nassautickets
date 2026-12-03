import {
  chamarNovamente, chamarProximo, finalizarAtendimento, iniciarAtendimento,
  obterEstadoAtendente, registrarNaoComparecimento,
} from '../services/atendimentoService.js';
import { encerrarSessao, iniciarSessao, listarGuichesDisponiveis } from '../services/sessaoService.js';

export async function status(req, res) { res.json(await obterEstadoAtendente(req.usuario.id)); }
export async function guichesDisponiveis(_req, res) { res.json({ guiches: await listarGuichesDisponiveis() }); }
export async function abrirSessao(req, res) { res.status(201).json({ sessao: await iniciarSessao(req.usuario.id, req.body?.guiche) }); }
export async function fecharSessao(req, res) { res.json(await encerrarSessao(req.usuario.id)); }
export async function chamar(req, res) { res.json(await chamarProximo(req.usuario.id)); }
export async function repetir(req, res) { res.json(await chamarNovamente(req.usuario.id)); }
export async function iniciar(req, res) { res.json(await iniciarAtendimento(req.usuario.id)); }
export async function finalizar(req, res) { res.json(await finalizarAtendimento(req.usuario.id)); }
export async function naoCompareceu(req, res) { res.json(await registrarNaoComparecimento(req.usuario.id)); }
