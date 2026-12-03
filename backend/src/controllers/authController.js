import { autenticar, renovarSessao, revogarRefresh } from '../services/authService.js';

const COOKIE = 'nassau_refresh';
const opcoesCookie = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

export async function login(req, res) {
  const resultado = await autenticar(req.body?.login, req.body?.senha);
  res.cookie(COOKIE, resultado.refreshToken, opcoesCookie());
  res.json({ accessToken: resultado.accessToken, usuario: resultado.usuario });
}

export async function refresh(req, res) {
  const resultado = await renovarSessao(req.cookies?.[COOKIE]);
  res.cookie(COOKIE, resultado.refreshToken, opcoesCookie());
  res.json({ accessToken: resultado.accessToken, usuario: resultado.usuario });
}

export async function logout(req, res) {
  await revogarRefresh(req.cookies?.[COOKIE], req.usuario?.id ?? null);
  res.clearCookie(COOKIE, { ...opcoesCookie(), maxAge: undefined });
  res.status(204).end();
}

export function me(req, res) {
  res.json({ usuario: req.usuario });
}
