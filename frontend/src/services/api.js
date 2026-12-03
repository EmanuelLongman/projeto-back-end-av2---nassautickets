const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';
const TEMPO_LIMITE_MS = 8000;
let token = localStorage.getItem('nassau_access_token');
let renovacaoEmAndamento = null;

export class ApiIndisponivelError extends Error {
  constructor(mensagem = 'Serviço temporariamente indisponível') { super(mensagem); this.name = 'ApiIndisponivelError'; }
}
export class ApiError extends Error {
  constructor(mensagem, status = 400) { super(mensagem); this.name = 'ApiError'; this.status = status; }
}

export function salvarToken(novoToken) {
  token = novoToken ?? null;
  if (token) localStorage.setItem('nassau_access_token', token);
  else localStorage.removeItem('nassau_access_token');
}

async function renovarToken() {
  if (!renovacaoEmAndamento) {
    renovacaoEmAndamento = fetch(`${BASE_URL}/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) {
          salvarToken(null);
          throw new ApiError('Sessão expirada. Entre novamente.', 401);
        }
        const dados = await res.json();
        salvarToken(dados.accessToken);
        return dados;
      })
      .catch((erro) => {
        if (erro instanceof ApiIndisponivelError || erro instanceof TypeError) throw erro;
        salvarToken(null);
        throw erro;
      })
      .finally(() => { renovacaoEmAndamento = null; });
  }
  return renovacaoEmAndamento;
}

async function requisitar(caminho, opcoes = {}, tentarRenovar = true) {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
    const headers = { 'Content-Type': 'application/json', ...(opcoes.headers ?? {}) };
    if (token && !caminho.startsWith('/auth/login') && !caminho.startsWith('/auth/refresh')) {
      headers.Authorization = `Bearer ${token}`;
    }
    const resposta = await fetch(`${BASE_URL}${caminho}`, {
      credentials: 'include', signal: controle.signal, ...opcoes, headers,
    });
    if (resposta.status === 503) throw new ApiIndisponivelError();
    if (resposta.status === 401 && tentarRenovar && !caminho.startsWith('/auth/')) {
      await renovarToken();
      return requisitar(caminho, opcoes, false);
    }
    if (resposta.status === 204) return null;
    const corpo = await resposta.json().catch(() => ({}));
    if (!resposta.ok) throw new ApiError(corpo.mensagem ?? 'Erro inesperado.', resposta.status);
    return corpo;
  } catch (erro) {
    if (erro.name === 'AbortError' || erro instanceof TypeError) throw new ApiIndisponivelError();
    throw erro;
  } finally { clearTimeout(timer); }
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });
export const verificarSaude = () => requisitar('/health');
export const emitirSenha = (tipo) => requisitar('/senhas', json('POST', { tipo }));
export const buscarPainel = () => requisitar('/painel');
export const login = async (dados) => {
  const resposta = await requisitar('/auth/login', json('POST', dados));
  salvarToken(resposta.accessToken);
  return resposta.usuario;
};
export const renovarSessao = async () => {
  const resposta = await renovarToken();
  return resposta.usuario;
};
export const logout = async () => {
  try { await requisitar('/auth/logout', json('POST', {}), false); }
  finally { salvarToken(null); }
};
export const buscarUsuarioAtual = () => requisitar('/auth/me');
export const obterStatusAtendente = () => requisitar('/atendente/status');
export const obterGuichesDisponiveis = () => requisitar('/atendente/guiches-disponiveis');
export const abrirSessaoAtendente = (guiche) => requisitar('/atendente/sessao', json('POST', { guiche }));
export const fecharSessaoAtendente = () => requisitar('/atendente/sessao', { method: 'DELETE' });
export const chamarProximo = () => requisitar('/atendente/chamar', json('POST', {}));
export const chamarNovamente = () => requisitar('/atendente/chamar-novamente', json('POST', {}));
export const iniciarAtendimento = () => requisitar('/atendente/iniciar', json('POST', {}));
export const finalizarAtendimento = () => requisitar('/atendente/finalizar', json('POST', {}));
export const registrarNaoComparecimento = () => requisitar('/atendente/nao-compareceu', json('POST', {}));
export const listarUsuarios = () => requisitar('/gestao/usuarios');
export const criarUsuario = (dados) => requisitar('/gestao/usuarios', json('POST', dados));
export const atualizarUsuario = (id, dados) => requisitar(`/gestao/usuarios/${id}`, json('PATCH', dados));
export const desidentificarUsuario = (id) => requisitar(`/gestao/usuarios/${id}`, json('PATCH', { desidentificar: true }));
export const listarGuiches = () => requisitar('/gestao/guiches');
export const criarGuiche = (numero) => requisitar('/gestao/guiches', json('POST', { numero }));
export const atualizarGuiche = (id, dados) => requisitar(`/gestao/guiches/${id}`, json('PATCH', dados));
export const buscarResumo = (periodo, data) => requisitar(`/relatorios/resumo?periodo=${periodo}&data=${data}`);
export const buscarDetalhado = (inicio, fim) => requisitar(`/relatorios/detalhado?inicio=${inicio}&fim=${fim}`);
export const buscarAuditoria = (inicio, fim) => requisitar(`/relatorios/auditoria?inicio=${inicio}&fim=${fim}`);
export const buscarDesempenho = (inicio, fim) => requisitar(`/relatorios/desempenho?inicio=${inicio}&fim=${fim}`);
