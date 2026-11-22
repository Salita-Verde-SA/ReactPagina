import { api } from './api'
import { armarQuery } from './eventosService'

const enc = encodeURIComponent

/**
 * Asistencia ("Asistiré"), amigos que van, actividad de un perfil y "me gusta" de eventos. El actor es siempre
 * la persona autenticada; la privacidad la decide el servidor (aquí no se filtra nada).
 */
export const AsistenciaService = {
  /** `{ voy, oculta }` de la asistencia propia al evento. */
  mia: (eventoId, opciones) => api.get(`/publicaciones/${enc(eventoId)}/asistencia/mia`, opciones),

  /** "Asistiré". `oculta` opcional; sin él el servidor conserva el valor actual. */
  marcar: (eventoId, oculta, opciones) =>
    api.put(`/publicaciones/${enc(eventoId)}/asistencia`, oculta === undefined ? undefined : { oculta }, opciones),

  quitar: (eventoId, opciones) => api.delete(`/publicaciones/${enc(eventoId)}/asistencia`, opciones),

  /** "Ocultar de mi actividad" para una asistencia puntual. */
  ocultar: (eventoId, oculta, opciones) => api.patch(`/publicaciones/${enc(eventoId)}/asistencia`, { oculta }, opciones),

  /** Amigos (seguimiento mutuo) con asistencia visible; `totalElementos` cuenta solo esos. */
  amigosVan: (eventoId, params = {}, opciones) =>
    api.get(`/publicaciones/${enc(eventoId)}/amigos-van${armarQuery(params)}`, opciones),

  /** Eventos próximos a los que van amigos: `{ publicacion, amigos, cantidad }`. */
  amigosVanInicio: (params = {}, opciones) => api.get(`/inicio/amigos-van${armarQuery(params)}`, opciones),

  /** Actividad de un perfil: `tipo` = `proximas` | `pasadas`. Items `{ publicacion, oculta }`. */
  actividad: (usuarioId, params = {}, opciones) =>
    api.get(`/usuarios/${enc(usuarioId)}/actividad${armarQuery(params)}`, opciones),

  /** `{ meGusta, likes }`. */
  meGusta: (eventoId, opciones) => api.get(`/publicaciones/${enc(eventoId)}/me-gusta`, opciones),
  darMeGusta: (eventoId, opciones) => api.put(`/publicaciones/${enc(eventoId)}/me-gusta`, undefined, opciones),
  quitarMeGusta: (eventoId, opciones) => api.delete(`/publicaciones/${enc(eventoId)}/me-gusta`, opciones),

  /** Mis eventos con me gusta: próximos primero. */
  favoritos: (params = {}, opciones) => api.get(`/usuarios/me/favoritos${armarQuery(params)}`, opciones),
}
