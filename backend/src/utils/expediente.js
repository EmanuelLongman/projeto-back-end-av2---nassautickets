export const HORA_INICIO = 7;
export const HORA_FIM = 17;

// Ativa o funcionamento fora do expediente somente em modo de teste.
export const MODO_TESTE = process.env.MODO_TESTE === 'true';

/** Expediente das 7h (inclusive) às 17h (exclusive). */
export function dentroDoExpediente(data = new Date()) {
  if (MODO_TESTE) return true;

  const hora = data.getHours();
  return hora >= HORA_INICIO && hora < HORA_FIM;
}
