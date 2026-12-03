import pool from '../config/db.js';

export async function auditarAcessoRelatorio(req, _res, next) {
  try {
    await pool.execute(
      'INSERT INTO eventos_seguranca (usuario_id, evento, detalhes, ocorrido_em) VALUES (?, ?, ?, ?)',
      [req.usuario.id, 'RELATORIO_ACESSADO', `${req.method} ${req.originalUrl}`.slice(0, 255), new Date()],
    );
    next();
  } catch (erro) { next(erro); }
}
