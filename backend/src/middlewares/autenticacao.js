import { verificarToken } from '../utils/tokens.js';
import { obterUsuarioAtivo } from '../services/authService.js';

export async function exigirAutenticacao(req, res, next) {
  const cabecalho = req.headers.authorization ?? '';
  const [tipo, token] = cabecalho.split(' ');
  if (tipo !== 'Bearer' || !token) return res.status(401).json({ mensagem: 'Autenticação necessária.' });
  try {
    const payload = verificarToken(token);
    if (payload.tipo !== 'access') return res.status(401).json({ mensagem: 'Token inválido.' });
    const usuario = await obterUsuarioAtivo(Number(payload.sub));
    if (!usuario) return res.status(401).json({ mensagem: 'Sessão inválida ou usuário inativo.' });
    req.usuario = usuario;
    next();
  } catch (erro) {
    if (erro.name === 'TokenExpiredError' || erro.name === 'JsonWebTokenError') {
      return res.status(401).json({ mensagem: 'Sessão expirada. Entre novamente.' });
    }
    next(erro);
  }
}

export function exigirGestor(req, res, next) {
  if (!req.usuario?.ehGestor) return res.status(403).json({ mensagem: 'Acesso permitido somente ao gestor.' });
  next();
}
