import { api } from './api'
import { armarQuery } from './eventosService'

const enc = encodeURIComponent

/**
 * Secciones del perfil. La privacidad (404/403, secciones ocultas, asistencias ocultas) la decide el servidor:
 * aquí no se filtra nada. `configuracion`/`guardar` son siempre de la persona autenticada.
 */
export const PerfilSeccionesService = {
  /** `{ secciones: [...] }` visibles de un perfil, en el orden del dueño. */
  secciones: (usuarioId, opciones) => api.get(`/usuarios/${enc(usuarioId)}/secciones`, opciones),

  /** `{ secciones: [{ tipo, visible }] }` propias (normalizadas). */
  configuracion: (opciones) => api.get('/usuarios/me/secciones-perfil', opciones),

  guardar: (secciones, opciones) => api.put('/usuarios/me/secciones-perfil', { secciones }, opciones),

  /** "Ver más" de Salidas que me gustan: items `{ publicacion, oculta }`. */
  salidasMeGustan: (usuarioId, params = {}, opciones) =>
    api.get(`/usuarios/${enc(usuarioId)}/secciones/salidas-me-gustan${armarQuery(params)}`, opciones),

  /** "Ver más" de Lugares que sigo: tarjetas de lugar. */
  lugaresSeguidos: (usuarioId, params = {}, opciones) =>
    api.get(`/usuarios/${enc(usuarioId)}/secciones/lugares-seguidos${armarQuery(params)}`, opciones),
}
