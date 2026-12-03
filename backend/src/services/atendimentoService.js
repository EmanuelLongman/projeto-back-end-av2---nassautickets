import pool from '../config/db.js';
import { ErroNegocio } from '../utils/erros.js';
import { transicaoPermitida } from '../utils/estadosSenha.js';
import { dentroDoExpediente } from '../utils/expediente.js';
import { dataReferencia } from '../utils/dataHora.js';
import { registrarEventoSenha } from './eventosService.js';
import { escolherProximoTipo, TIPOS } from './filaService.js';
import { buscarAtendimentoAtivo, contarFilas } from './senhaService.js';

async function obterSessao(conn, usuarioId) {
  const [[sessao]] = await conn.execute(
    `SELECT s.id, s.guiche_id, g.numero AS guiche FROM sessoes_atendente s
       JOIN guiches g ON g.id = s.guiche_id
      WHERE s.usuario_id = ? AND s.encerrada_em IS NULL LIMIT 1 FOR UPDATE`, [usuarioId],
  );
  if (!sessao) throw new ErroNegocio('Selecione um guichê para iniciar o atendimento.', 409);
  return sessao;
}

function verificarExpediente() {
  if (!dentroDoExpediente()) throw new ErroNegocio('Fora do expediente. Novas chamadas são permitidas das 7h às 17h.', 422);
}

export async function obterEstadoAtendente(usuarioId) {
  const sessao = await (async () => {
    const [rows] = await pool.execute(
      `SELECT s.id, s.guiche_id AS guicheId, g.numero AS guiche
         FROM sessoes_atendente s JOIN guiches g ON g.id = s.guiche_id
        WHERE s.usuario_id = ? AND s.encerrada_em IS NULL LIMIT 1`, [usuarioId],
    );
    return rows[0] ?? null;
  })();
  if (!sessao) return { sessao: null, atendimento: null, filas: await contarFilas() };
  const [atendimentos] = await pool.execute(
    `SELECT id, numero, tipo, estado, primeira_chamada_em AS primeiraChamadaEm,
            segunda_chamada_em AS segundaChamadaEm, inicio_atendimento_em AS inicioAtendimentoEm
       FROM senhas WHERE guiche_id = ? AND estado IN ('CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO')
      ORDER BY id DESC LIMIT 1`, [sessao.guicheId],
  );
  return { sessao, atendimento: atendimentos[0] ?? null, filas: await contarFilas() };
}

export async function chamarProximo(usuarioId) {
  verificarExpediente();
  const agora = new Date();
  const hoje = dataReferencia(agora);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const sessao = await obterSessao(conn, usuarioId);
    if (await buscarAtendimentoAtivo(conn, sessao.guiche_id)) {
      throw new ErroNegocio('Finalize o atendimento atual antes de chamar outra senha.', 409);
    }

    const [[controle]] = await conn.execute('SELECT data_ref, ultimo_tipo FROM fila_controle WHERE id = 1 FOR UPDATE');
    const ultimoTipo = controle.data_ref === hoje ? controle.ultimo_tipo : null;
    const [contagens] = await conn.execute(
      `SELECT tipo, COUNT(*) AS quantidade FROM senhas
        WHERE data_ref = ? AND estado = 'AGUARDANDO' AND descartada_em IS NULL GROUP BY tipo`, [hoje],
    );
    const filas = Object.fromEntries(TIPOS.map((t) => [t, Number(contagens.find((c) => c.tipo === t)?.quantidade ?? 0)]));
    const tipo = escolherProximoTipo(ultimoTipo, filas);
    if (!tipo) throw new ErroNegocio('Fila vazia. Não há senhas aguardando.', 404);

    const [candidatas] = await conn.execute(
      `SELECT id, numero, tipo FROM senhas
        WHERE data_ref = ? AND estado = 'AGUARDANDO' AND descartada_em IS NULL AND tipo = ?
        ORDER BY sequencia ASC LIMIT 1 FOR UPDATE`, [hoje, tipo],
    );
    const senha = candidatas[0];
    if (!senha) throw new ErroNegocio('Não foi possível localizar a próxima senha. Tente novamente.', 409);
    const [resultado] = await conn.execute(
      `UPDATE senhas SET estado = 'CHAMADA', guiche_id = ?, atendente_id = ?, primeira_chamada_em = ?
        WHERE id = ? AND estado = 'AGUARDANDO'`,
      [sessao.guiche_id, usuarioId, agora, senha.id],
    );
    if (resultado.affectedRows !== 1) throw new ErroNegocio('A senha já foi chamada por outro atendente.', 409);
    await conn.execute('UPDATE fila_controle SET data_ref = ?, ultimo_tipo = ? WHERE id = 1', [hoje, tipo]);
    await registrarEventoSenha(conn, senha.id, 'CHAMADA', usuarioId, sessao.guiche_id, agora);
    await conn.commit();
    return { ...senha, estado: 'CHAMADA', guiche: sessao.guiche, chamadaEm: agora };
  } catch (erro) {
    await conn.rollback();
    throw erro;
  } finally {
    conn.release();
  }
}

async function obterSenhaDaSessao(conn, usuarioId, estadosPermitidos) {
  const sessao = await obterSessao(conn, usuarioId);
  const [rows] = await conn.execute(
    `SELECT id, numero, tipo, estado, guiche_id FROM senhas
      WHERE guiche_id = ? AND atendente_id = ? AND estado IN (${estadosPermitidos.map(() => '?').join(',')})
      ORDER BY id DESC LIMIT 1 FOR UPDATE`,
    [sessao.guiche_id, usuarioId, ...estadosPermitidos],
  );
  if (!rows[0]) throw new ErroNegocio('Não existe senha nessa etapa para este guichê.', 409);
  return { sessao, senha: rows[0] };
}

async function transicionar(usuarioId, estadosOrigem, destino, campo = null) {
  const conn = await pool.getConnection();
  const agora = new Date();
  try {
    await conn.beginTransaction();
    const { sessao, senha } = await obterSenhaDaSessao(conn, usuarioId, estadosOrigem);
    if (!transicaoPermitida(senha.estado, destino)) throw new ErroNegocio(`Transição inválida: ${senha.estado} → ${destino}.`, 409);
    const atribuicoes = [`estado = ?`];
    const valores = [destino];
    if (campo) { atribuicoes.push(`${campo} = ?`); valores.push(agora); }
    valores.push(senha.id, ...estadosOrigem);
    const [resultado] = await conn.execute(
      `UPDATE senhas SET ${atribuicoes.join(', ')} WHERE id = ? AND estado IN (${estadosOrigem.map(() => '?').join(',')})`,
      valores,
    );
    if (resultado.affectedRows !== 1) throw new ErroNegocio('A senha mudou de estado. Atualize a tela e tente novamente.', 409);
    await registrarEventoSenha(conn, senha.id, destino, usuarioId, sessao.guiche_id, agora);
    await conn.commit();
    return { numero: senha.numero, tipo: senha.tipo, estado: destino, guiche: sessao.guiche, ocorridoEm: agora };
  } catch (erro) {
    await conn.rollback();
    throw erro;
  } finally {
    conn.release();
  }
}

export const chamarNovamente = (id) => {
  verificarExpediente();
  return transicionar(id, ['CHAMADA'], 'CHAMADA_NOVAMENTE', 'segunda_chamada_em');
};
export const iniciarAtendimento = (id) => {
  verificarExpediente();
  return transicionar(id, ['CHAMADA', 'CHAMADA_NOVAMENTE'], 'EM_ATENDIMENTO', 'inicio_atendimento_em');
};
export const finalizarAtendimento = (id) => transicionar(id, ['EM_ATENDIMENTO'], 'ATENDIDA', 'fim_atendimento_em');
export const registrarNaoComparecimento = (id) => transicionar(id, ['CHAMADA_NOVAMENTE'], 'NAO_COMPARECEU');
