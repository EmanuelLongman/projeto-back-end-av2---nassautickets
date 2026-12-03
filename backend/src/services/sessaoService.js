import pool from '../config/db.js';
import { ErroNegocio } from '../utils/erros.js';
import { registrarEventoSeguranca } from './eventosService.js';
import { buscarAtendimentoAtivo } from './senhaService.js';

export async function listarGuichesDisponiveis() {
  const [linhas] = await pool.execute(
    `SELECT g.numero FROM guiches g
      LEFT JOIN sessoes_atendente s ON s.guiche_id = g.id AND s.encerrada_em IS NULL
      WHERE g.ativo = TRUE AND s.id IS NULL ORDER BY g.numero`,
  );
  return linhas.map((l) => l.numero);
}

export async function obterSessaoAtiva(usuarioId) {
  const [linhas] = await pool.execute(
    `SELECT s.id, s.guiche_id AS guicheId, g.numero AS guiche
       FROM sessoes_atendente s JOIN guiches g ON g.id = s.guiche_id
      WHERE s.usuario_id = ? AND s.encerrada_em IS NULL LIMIT 1`,
    [usuarioId],
  );
  return linhas[0] ?? null;
}

export async function iniciarSessao(usuarioId, numeroGuiche) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Bloqueia o cadastro do atendente para evitar iniciar sessão em paralelo
    // com uma operação de inativação/desidentificação feita pelo gestor.
    const [[usuario]] = await conn.execute('SELECT id, ativo FROM usuarios WHERE id = ? FOR UPDATE', [usuarioId]);
    if (!usuario || !usuario.ativo) throw new ErroNegocio('Usuário inativo ou inexistente.', 401);
    const [[guiche]] = await conn.execute('SELECT id, ativo FROM guiches WHERE numero = ? FOR UPDATE', [numeroGuiche]);
    if (!guiche || !guiche.ativo) throw new ErroNegocio('Guichê inexistente ou inativo.', 404);
    const [[existente]] = await conn.execute(
      'SELECT id FROM sessoes_atendente WHERE usuario_id = ? AND encerrada_em IS NULL FOR UPDATE',
      [usuarioId],
    );
    if (existente) throw new ErroNegocio('Você já possui uma sessão de atendimento ativa.', 409);
    const [[ocupado]] = await conn.execute(
      'SELECT id FROM sessoes_atendente WHERE guiche_id = ? AND encerrada_em IS NULL FOR UPDATE',
      [guiche.id],
    );
    if (ocupado) throw new ErroNegocio('Este guichê já está sendo utilizado.', 409);
    const [result] = await conn.execute(
      'INSERT INTO sessoes_atendente (usuario_id, guiche_id, iniciada_em) VALUES (?, ?, ?)',
      [usuarioId, guiche.id, new Date()],
    );
    await registrarEventoSeguranca(conn, usuarioId, 'SESSAO_INICIADA', `Guichê ${numeroGuiche}`);
    await conn.commit();
    return { id: result.insertId, guicheId: guiche.id, guiche: numeroGuiche };
  } catch (erro) {
    await conn.rollback();
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroNegocio('Atendente ou guichê já possui sessão ativa.', 409);
    throw erro;
  } finally {
    conn.release();
  }
}

export async function encerrarSessao(usuarioId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [sessoes] = await conn.execute(
      'SELECT id, guiche_id FROM sessoes_atendente WHERE usuario_id = ? AND encerrada_em IS NULL FOR UPDATE',
      [usuarioId],
    );
    const sessao = sessoes[0];
    if (!sessao) throw new ErroNegocio('Não existe sessão ativa.', 404);
    const atendimento = await buscarAtendimentoAtivo(conn, sessao.guiche_id);
    if (atendimento) throw new ErroNegocio('Finalize ou registre o não comparecimento antes de sair do guichê.', 409);
    await conn.execute('UPDATE sessoes_atendente SET encerrada_em = ? WHERE id = ?', [new Date(), sessao.id]);
    await registrarEventoSeguranca(conn, usuarioId, 'SESSAO_ENCERRADA', null);
    await conn.commit();
    return { ok: true };
  } catch (erro) {
    await conn.rollback();
    throw erro;
  } finally {
    conn.release();
  }
}
