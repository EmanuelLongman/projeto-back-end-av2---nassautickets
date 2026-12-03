import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { ErroNegocio } from '../utils/erros.js';
import { gerarAccessToken, gerarRefreshToken, hashToken, verificarToken } from '../utils/tokens.js';
import { registrarEventoSeguranca } from './eventosService.js';

const usuarioPublico = (u) => ({ id: u.id, nome: u.nome, login: u.login, ehGestor: Boolean(u.eh_gestor) });

async function emitirParTokens(conn, usuario) {
  const accessToken = gerarAccessToken(usuario);
  const refreshToken = gerarRefreshToken(usuario);
  const expiraEm = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await conn.execute(
    'INSERT INTO refresh_tokens (usuario_id, token_hash, expira_em) VALUES (?, ?, ?)',
    [usuario.id, hashToken(refreshToken), expiraEm],
  );
  return { accessToken, refreshToken, usuario: usuarioPublico(usuario) };
}

export async function autenticar(login, senha) {
  if (!login || !senha) throw new ErroNegocio('Informe login e senha.', 400);
  const conn = await pool.getConnection();
  let transacaoAtiva = false;
  try {
    await conn.beginTransaction();
    transacaoAtiva = true;
    const [[usuario]] = await conn.execute(
      'SELECT id, nome, login, senha_hash, eh_gestor, ativo FROM usuarios WHERE login = ? LIMIT 1 FOR UPDATE',
      [String(login).trim()],
    );
    if (!usuario || !usuario.ativo || !(await bcrypt.compare(String(senha), usuario.senha_hash))) {
      await registrarEventoSeguranca(conn, usuario?.id ?? null, 'LOGIN_FALHOU', 'Tentativa de login não validada');
      await conn.commit();
      transacaoAtiva = false;
      throw new ErroNegocio('Usuário ou senha inválidos.', 401);
    }
    await registrarEventoSeguranca(conn, usuario.id, 'LOGIN_SUCESSO', null);
    const tokens = await emitirParTokens(conn, usuario);
    await conn.commit();
    transacaoAtiva = false;
    return tokens;
  } catch (erro) {
    if (transacaoAtiva) await conn.rollback().catch(() => {});
    throw erro;
  } finally {
    conn.release();
  }
}

export async function renovarSessao(refreshToken) {
  if (!refreshToken) throw new ErroNegocio('Sessão expirada. Entre novamente.', 401);
  let payload;
  try { payload = verificarToken(refreshToken); } catch { throw new ErroNegocio('Sessão expirada. Entre novamente.', 401); }
  if (payload.tipo !== 'refresh') throw new ErroNegocio('Token de renovação inválido.', 401);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[registro]] = await conn.execute(
      `SELECT u.id, u.nome, u.login, u.eh_gestor, u.ativo
         FROM refresh_tokens rt JOIN usuarios u ON u.id = rt.usuario_id
        WHERE rt.token_hash = ? AND rt.revogado_em IS NULL AND rt.expira_em > ?
          AND rt.usuario_id = ? FOR UPDATE`,
      [hashToken(refreshToken), new Date(), Number(payload.sub)],
    );
    if (!registro || !registro.ativo) throw new ErroNegocio('Sessão expirada. Entre novamente.', 401);
    await conn.execute('UPDATE refresh_tokens SET revogado_em = ? WHERE token_hash = ?', [new Date(), hashToken(refreshToken)]);
    const tokens = await emitirParTokens(conn, registro);
    await conn.commit();
    return tokens;
  } catch (erro) {
    await conn.rollback();
    throw erro;
  } finally {
    conn.release();
  }
}

export async function revogarRefresh(refreshToken, usuarioId = null) {
  if (!refreshToken) return;
  await pool.execute(
    `UPDATE refresh_tokens SET revogado_em = ?
      WHERE token_hash = ? AND revogado_em IS NULL${usuarioId ? ' AND usuario_id = ?' : ''}`,
    usuarioId ? [new Date(), hashToken(refreshToken), usuarioId] : [new Date(), hashToken(refreshToken)],
  );
}

export async function obterUsuarioAtivo(id) {
  const [[u]] = await pool.execute(
    'SELECT id, nome, login, eh_gestor FROM usuarios WHERE id = ? AND ativo = TRUE LIMIT 1', [id],
  );
  return u ? usuarioPublico(u) : null;
}
