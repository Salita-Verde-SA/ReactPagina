/** Acota `valor` al rango [min, max]; lo no numérico cae al mínimo. */
export function limitar(valor, min, max) {
  const n = Number(valor)
  if (Number.isNaN(n)) return min
  return Math.min(max, Math.max(min, n))
}
