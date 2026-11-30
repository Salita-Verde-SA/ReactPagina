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

/** Distancia vertical (px) para cerrar el visor al bajar o abrir los comentarios al subir. */
export const UMBRAL_CIERRE = 80
/** Un gesto vertical más corto pero rápido también cuenta: al menos este recorrido (px) y esta velocidad (px/ms). */
const RECORRIDO_VELOZ = 40
const VELOCIDAD_MINIMA = 0.5

/**
 * Función pura: dado el desplazamiento (`dx`, `dy` en px) y la duración (`dt` en ms) de un gesto táctil, devuelve
 * `'abajo'`, `'arriba'` o `null`. Exige el eje vertical dominante y más de 80 px, o un gesto rápido (más de 40 px a
 * 0,5 px/ms o más). El arrastre lento largo cuenta: el visor acompaña al dedo mientras baja.
 */
export function detectarVertical(dx, dy, dt) {
  const ady = Math.abs(dy)
  if (ady <= Math.abs(dx)) return null
  const largo = ady > UMBRAL_CIERRE
  const veloz = ady > RECORRIDO_VELOZ && ady / Math.max(dt, 1) >= VELOCIDAD_MINIMA
  if (!largo && !veloz) return null
  return dy > 0 ? 'abajo' : 'arriba'
}

/** Cuánto baja la foto con el dedo (solo hacia abajo, 1:1). */
export function desplazamientoCierre(dy) {
  return Math.max(0, dy)
}

/** Opacidad del fondo mientras se baja: 1 en reposo y hasta 0,2 al fondo del recorrido. */
export function opacidadFondo(dy) {
  return Math.max(0.2, 1 - desplazamientoCierre(dy) / 300)
}

/** Qué hacer al soltar: `'cerrar'` (bajó), `'comentarios'` (subió) o `'volver'` (no alcanzó o fue horizontal). */
export function decidirSoltar(dx, dy, dt) {
  const gesto = detectarVertical(dx, dy, dt)
  if (gesto === 'abajo') return 'cerrar'
  if (gesto === 'arriba') return 'comentarios'
  return 'volver'
}
