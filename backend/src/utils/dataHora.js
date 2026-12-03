const dois = (n) => String(n).padStart(2, '0');

export function dataReferencia(data = new Date()) {
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

export function inicioDoMes(data = new Date()) {
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-01`;
}

export function dataValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(valor ?? ''))) return false;
  const data = new Date(`${valor}T12:00:00`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}
