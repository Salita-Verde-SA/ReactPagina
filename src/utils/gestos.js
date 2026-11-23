/** Distancia horizontal mínima (px) para contar como deslizamiento. */
export const UMBRAL_DESLIZAMIENTO = 50
/** Más lento que esto (ms) es un arrastre, no un deslizamiento. */
const DURACION_MAXIMA = 1000

/**
 * Función pura: dado el desplazamiento (`dx`, `dy` en px) y la duración (`dt` en ms) de un gesto táctil, devuelve
 * `'izquierda'`, `'derecha'` o `null`. Exige más de 50 px, eje horizontal dominante y un gesto no demasiado lento.
 */
export function detectarDeslizamiento(dx, dy, dt) {
  if (dt > DURACION_MAXIMA) return null
  if (Math.abs(dx) <= UMBRAL_DESLIZAMIENTO || Math.abs(dx) <= Math.abs(dy)) return null
  return dx < 0 ? 'izquierda' : 'derecha'
}
