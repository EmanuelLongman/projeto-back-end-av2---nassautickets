import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import pool from '../config/db.js';
import { ErroNegocio } from '../utils/erros.js';
import { registrarEventoSeguranca } from './eventosService.js';

export async function listarUsuarios() {
  const [rows] = await pool.execute(
    `SELECT id, nome, login, eh_gestor AS ehGestor, ativo, (login LIKE 'desidentificado-%') AS desidentificado FROM usuarios ORDER BY nome`,
  );
  return rows.map((r) => ({ ...r, ehGestor: Boolean(r.ehGestor), ativo: Boolean(r.ativo), desidentificado: Boolean(r.desidentificado) }));
}

export async function criarUsuario(dados, gestorId) {
  const { nome, login, senha, ehGestor = false } = dados;
  if (!nome?.trim() || !login?.trim() || !senha || String(senha).length < 8 || (ehGestor !== true && ehGestor !== false)) {
    throw new ErroNegocio('Informe nome, login e senha com pelo menos 8 caracteres.', 400);
  }
  const hash = await bcrypt.hash(String(senha), 12);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute(
      'INSERT INTO usuarios (nome, login, senha_hash, eh_gestor, ativo) VALUES (?, ?, ?, ?, TRUE)',
      [nome.trim(), login.trim(), hash, ehGestor],
    );
    await registrarEventoSeguranca(conn, gestorId, 'USUARIO_CRIADO', `ID ${result.insertId}`);
    await conn.commit();
    return { id: result.insertId, nome: nome.trim(), login: login.trim(), ehGestor: ehGestor, ativo: true };
  } catch (erro) {
    await conn.rollback();
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroNegocio('Login já cadastrado ou já existe um gestor ativo.', 409);
    throw erro;
  } finally { conn.release(); }
}

export async function atualizarUsuario(id, dados, gestorId) {
  if (Number(id) === Number(gestorId) && dados.ativo === false) {
    throw new ErroNegocio('O gestor não pode inativar a própria conta.', 409);
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[atual]] = await conn.execute('SELECT id, login FROM usuarios WHERE id = ? FOR UPDATE', [id]);
    if (!atual) throw new ErroNegocio('Atendente não encontrado.', 404);
    if (String(atual.login).startsWith('desidentificado-')) throw new ErroNegocio('Este cadastro já foi desidentificado e não pode ser reativado ou editado.', 409);
    if (dados.ativo === false) {
      const [[sessao]] = await conn.execute('SELECT id FROM sessoes_atendente WHERE usuario_id = ? AND encerrada_em IS NULL FOR UPDATE', [id]);
      if (sessao) throw new ErroNegocio('O atendente precisa encerrar a sessão do guichê antes de ser inativado.', 409);
    }
    const campos = [];
    const valores = [];
    for (const campo of ['nome', 'login', 'ativo']) {
      if (dados[campo] !== undefined) {
        if (campo === 'ativo' && typeof dados[campo] !== 'boolean') throw new ErroNegocio('O campo ativo deve ser verdadeiro ou falso.', 400);
        const valor = campo === 'ativo' ? dados[campo] : String(dados[campo]).trim();
        if (campo !== 'ativo' && !valor) throw new ErroNegocio(`${campo} não pode ficar vazio.`, 400);
        campos.push(`${campo} = ?`); valores.push(valor);
      }
    }
    if (dados.senha) {
      if (String(dados.senha).length < 8) throw new ErroNegocio('A senha deve possuir pelo menos 8 caracteres.', 400);
      campos.push('senha_hash = ?'); valores.push(await bcrypt.hash(String(dados.senha), 12));
    }
    if (!campos.length) throw new ErroNegocio('Nenhum campo válido foi informado.', 400);
    valores.push(id);
    await conn.execute(`UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`, valores);
    await registrarEventoSeguranca(conn, gestorId, 'USUARIO_ATUALIZADO', `ID ${id}`);
    await conn.commit();
    return { ok: true };
  } catch (erro) {
    await conn.rollback();
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroNegocio('Login já está em uso.', 409);
    throw erro;
  } finally { conn.release(); }
}

export async function listarGuiches() {
  const [rows] = await pool.execute(
    `SELECT g.id, g.numero, g.ativo,
            (SELECT COUNT(*) FROM sessoes_atendente s WHERE s.guiche_id = g.id AND s.encerrada_em IS NULL) > 0 AS ocupado
       FROM guiches g ORDER BY g.numero`,
  );
  return rows.map((r) => ({ ...r, ativo: Boolean(r.ativo), ocupado: Boolean(r.ocupado) }));
}

export async function criarGuiche(numero, gestorId) {
  const n = Number(numero);
  if (!Number.isInteger(n) || n < 1 || n > 99) throw new ErroNegocio('Número do guichê deve ser um inteiro entre 1 e 99.', 400);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute('INSERT INTO guiches (numero, ativo) VALUES (?, TRUE)', [n]);
    await registrarEventoSeguranca(conn, gestorId, 'GUICHE_CRIADO', `Guichê ${n}`);
    await conn.commit();
    return { id: result.insertId, numero: n, ativo: true };
  } catch (erro) {
    await conn.rollback();
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroNegocio('Esse número de guichê já existe.', 409);
    throw erro;
  } finally { conn.release(); }
}

/**
 * Remove os identificadores diretos do cadastro sem quebrar a trilha histórica.
 * O ID técnico permanece referenciado pela auditoria; portanto, trata-se de
 * desidentificação/pseudonimização, não de anonimização irreversível.
 */
export async function desidentificarUsuario(id, gestorId) {
  if (Number(id) === Number(gestorId)) throw new ErroNegocio('O gestor não pode desidentificar a própria conta.', 409);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[usuario]] = await conn.execute('SELECT id FROM usuarios WHERE id = ? FOR UPDATE', [id]);
    if (!usuario) throw new ErroNegocio('Atendente não encontrado.', 404);
    const [[sessao]] = await conn.execute(
      'SELECT id FROM sessoes_atendente WHERE usuario_id = ? AND encerrada_em IS NULL FOR UPDATE', [id],
    );
    if (sessao) throw new ErroNegocio('Encerre a sessão de guichê antes de desidentificar o cadastro.', 409);
    const loginNeutro = `desidentificado-${id}`;
    const nomeNeutro = `Atendente desidentificado ${id}`;
    const senhaAleatoria = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);
    await conn.execute(
      `UPDATE usuarios SET nome = ?, login = ?, senha_hash = ?, eh_gestor = FALSE, ativo = FALSE
        WHERE id = ?`,
      [nomeNeutro, loginNeutro, senhaAleatoria, id],
    );
    await conn.execute('UPDATE refresh_tokens SET revogado_em = ? WHERE usuario_id = ? AND revogado_em IS NULL', [new Date(), id]);
    await registrarEventoSeguranca(conn, gestorId, 'USUARIO_DESIDENTIFICADO', `ID ${id}`);
    await conn.commit();
    return { ok: true, id, ativo: false };
  } catch (erro) {
    await conn.rollback();
    throw erro;
  } finally { conn.release(); }
}

export async function atualizarGuiche(id, dados, gestorId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[guiche]] = await conn.execute('SELECT id, numero FROM guiches WHERE id = ? FOR UPDATE', [id]);
    if (!guiche) throw new ErroNegocio('Guichê não encontrado.', 404);
    if (dados.ativo !== undefined && typeof dados.ativo !== 'boolean') {
      throw new ErroNegocio('O campo ativo deve ser verdadeiro ou falso.', 400);
    }
    const campos = [];
    const valores = [];
    if (dados.numero !== undefined) {
      const numero = Number(dados.numero);
      if (!Number.isInteger(numero) || numero < 1 || numero > 99) throw new ErroNegocio('Número do guichê deve ser um inteiro entre 1 e 99.', 400);
      campos.push('numero = ?'); valores.push(numero);
    }
    if (dados.ativo !== undefined) {
      if (!dados.ativo) {
        const [[sessao]] = await conn.execute('SELECT id FROM sessoes_atendente WHERE guiche_id = ? AND encerrada_em IS NULL FOR UPDATE', [id]);
        if (sessao) throw new ErroNegocio('Não é possível inativar um guichê em uso.', 409);
      }
      campos.push('ativo = ?'); valores.push(dados.ativo);
    }
    if (!campos.length) throw new ErroNegocio('Informe número ou situação para atualizar o guichê.', 400);
    valores.push(id);
    await conn.execute(`UPDATE guiches SET ${campos.join(', ')} WHERE id = ?`, valores);
    await registrarEventoSeguranca(conn, gestorId, 'GUICHE_ATUALIZADO', `Guichê ${guiche.numero}`);
    await conn.commit();
    return { ok: true };
  } catch (erro) {
    await conn.rollback();
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroNegocio('Esse número de guichê já está em uso.', 409);
    throw erro;
  } finally { conn.release(); }
}
