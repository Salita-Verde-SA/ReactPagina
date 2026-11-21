import { api } from './api'

/** Notificaciones de la red social. Los errores se propagan como `ApiError`. */
export const notificacionesService = {
  listar: (page = 0) => api.get(`/notificaciones?page=${page}`),
  async noLeidas() {
    const respuesta = await api.get('/notificaciones/no-leidas')
    return respuesta?.cantidad ?? 0
  },
  /** Sin `ids` marca todas las propias. Devuelve `{ cantidad }` (las que quedan sin leer). */
  marcarLeidas: (ids) => api.post('/notificaciones/leidas', ids && ids.length ? { ids } : {}),
}
