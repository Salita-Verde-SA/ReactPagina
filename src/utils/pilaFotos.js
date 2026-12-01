import { urlImagen, urlObjetoImagen, urlPortada } from './imagenes'

/** Tiempo mínimo entre dos pasos de la rueda sobre la pila (un gesto, una foto). */
export const ENFRIAMIENTO_RUEDA_MS = 350
/** Giro mínimo de la rueda (en píxeles de delta) para contar como gesto. */
const UMBRAL_RUEDA = 4

/**
 * Fotos de la pila: la portada siempre primero (o el placeholder si el evento no tiene) y luego cada URL de
 * `imagenes` válida, sin vacíos ni repetidos (también frente a la portada).
 */
export function fotosDelEvento(evento) {
  const fotos = [urlPortada(evento)]
  const vistas = new Set(fotos)
  const portadaCruda = typeof evento?.imagenPortada === 'string' ? evento.imagenPortada.trim() : ''
  if (portadaCruda) vistas.add(portadaCruda)
  for (const cruda of Array.isArray(evento?.imagenes) ? evento.imagenes : []) {
    if (typeof cruda !== 'string' || vistas.has(cruda.trim())) continue
    const url = urlImagen(cruda) ?? urlObjetoImagen(cruda) // las fotos del evento se guardan por nombre de objeto
    if (!url || vistas.has(url)) continue
    vistas.add(cruda.trim())
    vistas.add(url)
    fotos.push(url)
  }
  return fotos
}

/** Índice siguiente tras mover `delta` fotos, sin dar la vuelta (`±Infinity` salta al extremo). */
export function siguienteIndice(actual, total, delta) {
  if (!(total > 0)) return 0
  const destino = actual + delta
  return Math.min(Math.max(destino, 0), total - 1)
}

/** Fotos que mueve un evento de rueda: ±1 en la dirección del giro, 0 si es mínimo o está enfriando. */
export function pasoPorRueda(deltaY, ultimoMs, ahoraMs) {
  if (!(Math.abs(deltaY) >= UMBRAL_RUEDA)) return 0
  if (ahoraMs - ultimoMs < ENFRIAMIENTO_RUEDA_MS) return 0
  return deltaY > 0 ? 1 : -1
}

