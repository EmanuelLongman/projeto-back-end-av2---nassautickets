export const TRANSICOES_SENHA = Object.freeze({
  EMITIDA: ['AGUARDANDO'],
  AGUARDANDO: ['CHAMADA'],
  CHAMADA: ['CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'],
  CHAMADA_NOVAMENTE: ['EM_ATENDIMENTO', 'NAO_COMPARECEU'],
  EM_ATENDIMENTO: ['ATENDIDA'],
  ATENDIDA: [],
  NAO_COMPARECEU: [],
});

export function transicaoPermitida(origem, destino) {
  return TRANSICOES_SENHA[origem]?.includes(destino) ?? false;
}
