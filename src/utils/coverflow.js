/** Cuántas fotos a cada lado de la activa se dibujan en el carrusel. */
export const ALCANCE_COVERFLOW = 2

/**
 * Función pura: las fotos que se dibujan en el coverflow (la activa y hasta `alcance` vecinas a cada lado) con su
 * `desfase` respecto de la activa (negativo = izquierda). No devuelve índices fuera de rango; un activo inválido
 * o un total de 0 dan una lista vacía.
 */
export function posicionesCoverflow(activo, total, alcance = ALCANCE_COVERFLOW) {
  if (!Number.isInteger(activo) || activo < 0 || activo >= total) return []
  const posiciones = []
  for (let desfase = -alcance; desfase <= alcance; desfase += 1) {
    const indice = activo + desfase
    if (indice >= 0 && indice < total) posiciones.push({ indice, desfase })
  }
  return posiciones
}
