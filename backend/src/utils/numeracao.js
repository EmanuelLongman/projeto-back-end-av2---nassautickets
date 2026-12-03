const doisDigitos = (n) => String(n).padStart(2, '0');
export { dataReferencia } from './dataHora.js';

export function formatarNumero(data, tipo, sequencia) {
  const yy = doisDigitos(data.getFullYear() % 100);
  const mm = doisDigitos(data.getMonth() + 1);
  const dd = doisDigitos(data.getDate());
  return `${yy}${mm}${dd}-${tipo}${String(sequencia).padStart(3, '0')}`;
}
