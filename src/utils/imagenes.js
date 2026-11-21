import { construirUrl } from '../services/api'

export const PLACEHOLDER_PORTADA = '/img/img-eventos/Fondo%20degrade%20Inicio%20de%20sesion%20Morado.%2014.png'

/**
 * URL de la portada de una publicación:
 * `/img/...` es un archivo estático del frontend (se codifica por los espacios);
 * otro valor no vacío se sirve desde la API; vacío usa el placeholder.
 */
export function urlPortada(publicacion) {
  const portada = publicacion?.imagenPortada
  if (typeof portada !== 'string' || !portada.trim()) return PLACEHOLDER_PORTADA
  if (portada.startsWith('/img/')) return encodeURI(portada)
  return construirUrl(`/publicaciones/${publicacion.id}/portada`)
}

/** Imagen de lugar o usuario: solo rutas del sitio o URLs http(s); `null` si no es válida. */
export function urlImagen(valor) {
  if (typeof valor !== 'string' || !valor.trim()) return null
  return valor.startsWith('/') || /^https?:\/\//i.test(valor) ? encodeURI(valor) : null
}

/** "sábado, 5 de diciembre" (+ " · 23:30" si hay hora). Vacío si la fecha no es válida. */
export function formatearFechaEvento(fechaIso, hora) {
  if (!fechaIso) return ''
  const fecha = new Date(fechaIso)
  if (Number.isNaN(fecha.getTime())) return ''
  const texto = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(fecha)
  return hora ? `${texto} · ${hora}` : texto
}
