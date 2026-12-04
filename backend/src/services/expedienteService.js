import pool from '../config/db.js';
import { dataReferencia } from '../utils/dataHora.js';
import { HORA_FIM, MODO_TESTE } from '../utils/expediente.js';
import { registrarEventoSenha } from './eventosService.js';

/** Marca sobras de fila sem criar um novo estado da senha (RN13). */
export async function descartarSenhasFimExpediente(agora = new Date()) {
  if (MODO_TESTE || agora.getHours() < HORA_FIM) return 0;

  const dataRef = dataReferencia(agora);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    await conn.execute(
      'SELECT id FROM fila_controle WHERE id = 1 FOR UPDATE'
    );

    const [pendentes] = await conn.execute(
      `SELECT id FROM senhas
       WHERE data_ref = ?
       AND estado = 'AGUARDANDO'
       AND descartada_em IS NULL FOR UPDATE`,
      [dataRef],
    );

    if (!pendentes.length) {
      await conn.commit();
      return 0;
    }

    await conn.execute(
      `UPDATE senhas
       SET descartada_em = ?, motivo_descarte = 'FIM_EXPEDIENTE'
       WHERE data_ref = ?
       AND estado = 'AGUARDANDO'
       AND descartada_em IS NULL`,
      [agora, dataRef],
    );

    for (const senha of pendentes) {
      await registrarEventoSenha(
        conn,
        senha.id,
        'DESCARTADA_FIM_EXPEDIENTE',
        null,
        null,
        agora
      );
    }

    await conn.commit();
    return pendentes.length;
  } catch (erro) {
    await conn.rollback();
    throw erro;
  } finally {
    conn.release();
  }
}
