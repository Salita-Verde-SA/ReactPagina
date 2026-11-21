/**
 * Pasos del control de precio máximo (ARS): Gratis (precioMax=0), tres topes y "Sin límite" (sin filtro).
 * Son los saltos que cubren las entradas típicas del catálogo; un valor de la URL fuera de los pasos se
 * representa en el más cercano sin modificarlo hasta que se mueve el control.
 */
export const PASOS_PRECIO = [
  { valor: 0, etiqueta: 'Gratis', texto: 'Gratis' },
  { valor: 5000, etiqueta: '$5.000', texto: 'Hasta $5.000' },
  { valor: 10000, etiqueta: '$10.000', texto: 'Hasta $10.000' },
  { valor: 20000, etiqueta: '$20.000', texto: 'Hasta $20.000' },
  { valor: null, etiqueta: 'Sin límite', texto: 'Sin límite' },
]

/** Índice del paso para un `precioMax` (string o número; vacío/ausente = "Sin límite"; si no coincide, el más cercano). */
export function indiceDePrecio(precioMax) {
  if (precioMax === undefined || precioMax === null || String(precioMax).trim() === '') return PASOS_PRECIO.length - 1
  const n = Number(precioMax)
  if (!Number.isFinite(n) || n < 0) return PASOS_PRECIO.length - 1
  let mejor = 0
  let distancia = Infinity
  PASOS_PRECIO.forEach((paso, i) => {
    if (paso.valor === null) return
    const d = Math.abs(paso.valor - n)
    if (d < distancia) {
      distancia = d
      mejor = i
    }
  })
  return mejor
}

/** `precioMax` del paso `indice` (acotado) como string para la URL, o `undefined` si es "Sin límite". */
export function precioDeIndice(indice) {
  const i = Math.min(PASOS_PRECIO.length - 1, Math.max(0, Math.round(indice)))
  const valor = PASOS_PRECIO[i].valor
  return valor === null ? undefined : String(valor)
}

/** Índice del paso más cercano a la posición `fraccion` (0-1) a lo largo de la pista. */
export function indiceDeFraccion(fraccion) {
  const f = Math.min(1, Math.max(0, Number.isFinite(fraccion) ? fraccion : 0))
  return Math.round(f * (PASOS_PRECIO.length - 1))
}
