import { construirUrl } from '../services/api'

/** Tope de peso y de duración de un video de lugar (el servidor valida el peso y la duración declarada). */
export const MAX_BYTES_VIDEO = 15 * 1024 * 1024
export const MAX_SEGUNDOS_VIDEO = 15
/** Mismo margen que el servidor: 15,5 s por el redondeo de algunos reproductores. */
const TOLERANCIA_SEGUNDOS = 15.5
const TIPOS_VIDEO = ['video/mp4', 'video/webm']

/**
 * ¿Se puede reproducir un video "de adorno" (hover, autoplay)? Solo con puntero fino con hover, sin movimiento
 * reducido y sin ahorro de datos. Nunca en táctil.
 */
export function puedeReproducirVideo({ hoverFino, movimientoReducido, ahorroDatos } = {}) {
  return Boolean(hoverFino) && !movimientoReducido && !ahorroDatos
}

/** Lee las condiciones del dispositivo (matchMedia y Network Information) en el momento de la llamada. */
export function condicionesDeVideo() {
  const media = (consulta) => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia(consulta).matches
  return {
    hoverFino: media('(hover: hover) and (pointer: fine)'),
    movimientoReducido: media('(prefers-reduced-motion: reduce)'),
    ahorroDatos: typeof navigator !== 'undefined' && Boolean(navigator.connection?.saveData),
  }
}

/** Duración en segundos de un archivo de video, leyendo sus metadatos con un elemento `<video>` (sin subirlo). */
export function leerDuracionVideo(archivo) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo)
    const video = document.createElement('video')
    const limpiar = () => {
      URL.revokeObjectURL(url)
      video.removeAttribute('src')
    }
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      const duracion = video.duration
      limpiar()
      Number.isFinite(duracion) ? resolver(duracion) : rechazar(new Error('Duración desconocida'))
    }
    video.onerror = () => {
      limpiar()
      rechazar(new Error('No se pudo leer el video'))
    }
    video.src = url
  })
}

/**
 * Valida un video antes de subirlo: tipo declarado, peso y duración (la lectura de la duración se inyecta).
 * Devuelve `{ ok: true, duracion }` o `{ ok: false, mensaje }`.
 */
export async function validarVideoLocal(archivo, leerDuracion = leerDuracionVideo) {
  if (!archivo || !TIPOS_VIDEO.includes(archivo.type)) {
    return { ok: false, mensaje: 'Elegí un video MP4 o WebM.' }
  }
  if (archivo.size > MAX_BYTES_VIDEO) {
    const mb = Math.ceil(archivo.size / (1024 * 1024))
    return { ok: false, mensaje: `El video pesa ${mb} MB. El máximo es 15 MB.` }
  }
  let duracion
  try {
    duracion = await leerDuracion(archivo)
  } catch {
    return { ok: false, mensaje: 'No pudimos leer el video. Probá con otro archivo.' }
  }
  if (duracion > TOLERANCIA_SEGUNDOS) {
    return { ok: false, mensaje: `El video dura ${Math.round(duracion)} s. El máximo es ${MAX_SEGUNDOS_VIDEO} s.` }
  }
  return { ok: true, duracion }
}

/** URL del video del lugar con su versión (cambia al reemplazarlo: caché inmutable); `null` si no tiene. */
export function urlVideoLugar(lugar) {
  if (!lugar?.video?.version) return null
  return construirUrl(`/lugares/${encodeURIComponent(lugar.id)}/video?v=${encodeURIComponent(lugar.video.version)}`)
}
