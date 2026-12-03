import { ErroNegocio } from '../utils/erros.js';

const ERROS_DE_CONEXAO = new Set(['ECONNREFUSED','ENOTFOUND','ETIMEDOUT','PROTOCOL_CONNECTION_LOST','ER_CON_COUNT_ERROR','ECONNRESET','ER_ACCESS_DENIED_ERROR','ER_BAD_DB_ERROR','PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR']);
export function rotaNaoEncontrada(_req, res) { res.status(404).json({ mensagem: 'Rota não encontrada.' }); }

// O cliente recebe apenas mensagens controladas; SQL e stack trace ficam no log do servidor.
// eslint-disable-next-line no-unused-vars
export function tratarErros(erro, _req, res, _next) {
  if (erro instanceof ErroNegocio) return res.status(erro.status).json({ mensagem: erro.message });
  if (erro.type === 'entity.parse.failed') return res.status(400).json({ mensagem: 'JSON inválido.' });
  if (ERROS_DE_CONEXAO.has(erro.code)) {
    console.error('[banco] indisponível:', erro.code);
    return res.status(503).json({ mensagem: 'Serviço temporariamente indisponível.' });
  }
  if (erro.code === 'ER_DUP_ENTRY') return res.status(409).json({ mensagem: 'Registro já cadastrado.' });
  console.error('[erro]', erro);
  return res.status(500).json({ mensagem: 'Erro interno do servidor.' });
}
