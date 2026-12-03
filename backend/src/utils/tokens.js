import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const segredo = () => {
  const valor = process.env.JWT_SECRET;
  if (!valor || valor.length < 32) throw new Error('JWT_SECRET deve possuir pelo menos 32 caracteres.');
  return valor;
};

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export function gerarAccessToken(usuario) {
  return jwt.sign(
    { sub: String(usuario.id), tipo: 'access' },
    segredo(),
    { expiresIn: '15m', issuer: 'nassautickets' },
  );
}

export function gerarRefreshToken(usuario) {
  return jwt.sign(
    { sub: String(usuario.id), tipo: 'refresh' },
    segredo(),
    { expiresIn: '7d', issuer: 'nassautickets' },
  );
}

export function verificarToken(token) {
  return jwt.verify(token, segredo(), { issuer: 'nassautickets' });
}
