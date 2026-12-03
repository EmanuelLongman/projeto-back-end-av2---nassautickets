import pool from '../config/db.js';
import { ErroNegocio } from '../utils/erros.js';
import { dataReferencia, dataValida, inicioDoMes } from '../utils/dataHora.js';

function validarIntervalo(inicio, fim) {
  if (!dataValida(inicio) || !dataValida(fim) || inicio > fim) {
    throw new ErroNegocio('Informe um intervalo válido no formato AAAA-MM-DD.', 400);
  }
}

export async function resumoRelatorio(periodo = 'diario', data = new Date()) {
  const referencia = typeof data === 'string' ? data : dataReferencia(data);
  if (!dataValida(referencia)) throw new ErroNegocio('Data inválida. Use AAAA-MM-DD.', 400);
  const inicio = periodo === 'mensal' ? inicioDoMes(new Date(`${referencia}T12:00:00`)) : referencia;
  const mesBase = new Date(`${inicio}T12:00:00`);
  const ultimoDia = new Date(mesBase.getFullYear(), mesBase.getMonth() + 1, 0).getDate();
  const fim = periodo === 'mensal'
    ? `${mesBase.getFullYear()}-${String(mesBase.getMonth() + 1).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`
    : referencia;
  if (!['diario', 'mensal'].includes(periodo)) throw new ErroNegocio('Período deve ser diario ou mensal.', 400);

  const [totais] = await pool.execute(
    `SELECT COUNT(*) AS emitidas,
            SUM(estado = 'ATENDIDA') AS atendidas,
            SUM(estado = 'NAO_COMPARECEU') AS naoCompareceu,
            SUM(descartada_em IS NOT NULL) AS descartadas,
            SUM(estado = 'AGUARDANDO' AND descartada_em IS NULL) AS aguardando
       FROM senhas WHERE data_ref BETWEEN ? AND ?`, [inicio, fim],
  );
  const [porTipo] = await pool.execute(
    `SELECT tipo, COUNT(*) AS emitidas, SUM(estado = 'ATENDIDA') AS atendidas,
            SUM(estado = 'NAO_COMPARECEU') AS naoCompareceu
       FROM senhas WHERE data_ref BETWEEN ? AND ? GROUP BY tipo ORDER BY FIELD(tipo,'SP','SE','SG')`, [inicio, fim],
  );
  const [tempos] = await pool.execute(
    `SELECT tipo, ROUND(AVG(TIMESTAMPDIFF(SECOND, inicio_atendimento_em, fim_atendimento_em)) / 60, 2) AS tmMinutos
       FROM senhas WHERE data_ref BETWEEN ? AND ? AND estado = 'ATENDIDA'
         AND inicio_atendimento_em IS NOT NULL AND fim_atendimento_em IS NOT NULL
       GROUP BY tipo ORDER BY FIELD(tipo,'SP','SE','SG')`, [inicio, fim],
  );
  return { periodo, inicio, fim, totais: totais[0], porTipo, tempoMedio: tempos };
}

export async function relatorioDetalhado(inicio, fim) {
  validarIntervalo(inicio, fim);
  const [rows] = await pool.execute(
    `SELECT s.numero, s.tipo, s.estado, s.emitida_em AS emitidaEm,
            s.fim_atendimento_em AS atendidaEm,
            CASE WHEN s.estado = 'ATENDIDA' THEN g.numero ELSE NULL END AS guiche,
            s.descartada_em AS descartadaEm, s.motivo_descarte AS motivoDescarte
       FROM senhas s LEFT JOIN guiches g ON g.id = s.guiche_id
      WHERE s.data_ref BETWEEN ? AND ? ORDER BY s.emitida_em, s.id`, [inicio, fim],
  );
  return rows;
}

export async function relatorioAuditoria(inicio, fim) {
  validarIntervalo(inicio, fim);
  const [rows] = await pool.execute(
    `SELECT s.numero, s.tipo, u.id AS atendenteId, g.numero AS guiche,
            s.primeira_chamada_em AS primeiraChamada,
            s.segunda_chamada_em AS segundaChamada,
            s.inicio_atendimento_em AS inicioAtendimento,
            s.fim_atendimento_em AS fimAtendimento,
            s.estado
       FROM senhas s LEFT JOIN usuarios u ON u.id = s.atendente_id
       LEFT JOIN guiches g ON g.id = s.guiche_id
      WHERE s.data_ref BETWEEN ? AND ?
        ORDER BY s.emitida_em, s.id`, [inicio, fim],
  );
  return rows;
}

export async function relatorioDesempenho(inicio, fim) {
  validarIntervalo(inicio, fim);
  const [[indicadores]] = await pool.execute(
    `SELECT COUNT(*) AS emitidas,
            SUM(estado = 'ATENDIDA') AS atendidas,
            SUM(estado = 'NAO_COMPARECEU') AS naoCompareceu,
            ROUND(100 * SUM(estado = 'NAO_COMPARECEU') / NULLIF(COUNT(*),0), 2) AS taxaNaoComparecimento,
            ROUND(AVG(TIMESTAMPDIFF(SECOND, emitida_em, inicio_atendimento_em)) / 60, 2) AS esperaMediaMinutos,
            ROUND(AVG(TIMESTAMPDIFF(SECOND, inicio_atendimento_em, fim_atendimento_em)) / 60, 2) AS atendimentoMedioMinutos
       FROM senhas WHERE data_ref BETWEEN ? AND ?`, [inicio, fim],
  );
  const [porHora] = await pool.execute(
    `SELECT HOUR(emitida_em) AS hora, COUNT(*) AS quantidade FROM senhas
      WHERE data_ref BETWEEN ? AND ? GROUP BY HOUR(emitida_em) ORDER BY hora`, [inicio, fim],
  );
  const [porGuiche] = await pool.execute(
    `SELECT g.numero AS guiche, COUNT(s.id) AS atendimentos
       FROM senhas s JOIN guiches g ON g.id = s.guiche_id
      WHERE s.data_ref BETWEEN ? AND ? AND s.estado = 'ATENDIDA'
      GROUP BY g.numero ORDER BY g.numero`, [inicio, fim],
  );
  const [porAtendente] = await pool.execute(
    `SELECT u.id AS atendenteId, COUNT(s.id) AS atendimentos
       FROM senhas s JOIN usuarios u ON u.id = s.atendente_id
      WHERE s.data_ref BETWEEN ? AND ? AND s.estado = 'ATENDIDA'
      GROUP BY u.id ORDER BY atendimentos DESC`, [inicio, fim],
  );
  return { indicadores, porHora, porGuiche, porAtendente, referenciaNaoComparecimento: 5 };
}
