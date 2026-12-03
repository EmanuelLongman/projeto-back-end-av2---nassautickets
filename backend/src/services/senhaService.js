import pool from '../config/db.js';
import { ErroNegocio } from '../utils/erros.js';
import { dentroDoExpediente } from '../utils/expediente.js';
import { dataReferencia, formatarNumero } from '../utils/numeracao.js';
import { registrarEventoSenha } from './eventosService.js';
import { TIPOS } from './filaService.js';

const SEQUENCIAL_MAXIMO = 999;
const ESTADOS_ATIVOS = ['CHAMADA', 'CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'];

export async function emitirSenha(tipo, agora = new Date()) {
  if (!TIPOS.includes(tipo)) throw new ErroNegocio('Tipo de senha inválido. Use SP, SG ou SE.', 400);
  if (!dentroDoExpediente(agora)) throw new ErroNegocio('Fora do horário de atendimento (7h às 17h).', 422);

  const dataRef = dataReferencia(agora);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      'INSERT IGNORE INTO contadores_senha (tipo, data_ref, ultimo_seq) VALUES (?, ?, 0)',
      [tipo, dataRef],
    );
    const [[contador]] = await conn.execute(
      'SELECT ultimo_seq FROM contadores_senha WHERE tipo = ? AND data_ref = ? FOR UPDATE',
      [tipo, dataRef],
    );
    const sequencia = Number(contador.ultimo_seq) + 1;
    if (sequencia > SEQUENCIAL_MAXIMO) throw new ErroNegocio(`Limite diário de senhas ${tipo} atingido.`, 409);

    await conn.execute(
      'UPDATE contadores_senha SET ultimo_seq = ? WHERE tipo = ? AND data_ref = ?',
      [sequencia, tipo, dataRef],
    );
    const numero = formatarNumero(agora, tipo, sequencia);
    const [resultado] = await conn.execute(
      `INSERT INTO senhas (numero, tipo, sequencia, data_ref, estado, emitida_em)
       VALUES (?, ?, ?, ?, 'EMITIDA', ?)`,
      [numero, tipo, sequencia, dataRef, agora],
    );
    await registrarEventoSenha(conn, resultado.insertId, 'EMITIDA');
    await conn.execute("UPDATE senhas SET estado = 'AGUARDANDO' WHERE id = ? AND estado = 'EMITIDA'", [resultado.insertId]);
    await registrarEventoSenha(conn, resultado.insertId, 'AGUARDANDO');
    await conn.commit();
    return { numero, tipo, estado: 'AGUARDANDO', emitidaEm: agora.toISOString() };
  } catch (erro) {
    await conn.rollback();
    throw erro;
  } finally {
    conn.release();
  }
}

export async function listarPainel(agora = new Date()) {
  const dataRef = dataReferencia(agora);
  const [linhas] = await pool.execute(
    `SELECT s.numero, s.tipo, g.numero AS guiche,
            e.ocorrido_em AS chamada_em,
            (e.estado = 'CHAMADA_NOVAMENTE') AS ultima_chamada
       FROM eventos_senha e
       JOIN senhas s ON s.id = e.senha_id
       JOIN guiches g ON g.id = e.guiche_id
      WHERE s.data_ref = ? AND e.estado IN ('CHAMADA', 'CHAMADA_NOVAMENTE')
      ORDER BY e.ocorrido_em DESC, e.id DESC LIMIT 5`,
    [dataRef],
  );
  return linhas.map((l) => ({
    numero: l.numero,
    tipo: l.tipo,
    guiche: l.guiche,
    ultimaChamada: Boolean(l.ultima_chamada),
    chamadaEm: l.chamada_em,
  }));
}

export async function contarFilas(agora = new Date()) {
  const [linhas] = await pool.execute(
    `SELECT tipo, COUNT(*) AS quantidade FROM senhas
      WHERE data_ref = ? AND estado = 'AGUARDANDO' AND descartada_em IS NULL GROUP BY tipo`,
    [dataReferencia(agora)],
  );
  return Object.fromEntries(TIPOS.map((tipo) => [tipo, Number(linhas.find((l) => l.tipo === tipo)?.quantidade ?? 0)]));
}

export async function buscarAtendimentoAtivo(conn, guicheId) {
  const [linhas] = await conn.execute(
    `SELECT id, numero, tipo, estado, primeira_chamada_em, segunda_chamada_em,
            inicio_atendimento_em, emitida_em
       FROM senhas WHERE guiche_id = ? AND estado IN (${ESTADOS_ATIVOS.map(() => '?').join(',')})
      ORDER BY id DESC LIMIT 1 FOR UPDATE`,
    [guicheId, ...ESTADOS_ATIVOS],
  );
  return linhas[0] ?? null;
}
