export const CICLO = ['SP', 'SE', 'SG'];
export const TIPOS = CICLO;

/** Seleciona o próximo tipo no ciclo SP -> SE -> SG, ignorando filas vazias. */
export function escolherProximoTipo(ultimoTipo, filas) {
  const posicaoAtual = CICLO.indexOf(ultimoTipo);
  for (let passo = 1; passo <= CICLO.length; passo += 1) {
    const tipo = CICLO[(posicaoAtual + passo) % CICLO.length];
    if ((filas[tipo] ?? 0) > 0) return tipo;
  }
  return null;
}
