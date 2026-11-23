import { api } from './api'

/** Chat 1:1 entre amigos. Todo sobre `api.*`; los errores se propagan como `ApiError`. `opciones` admite `{ signal }`. */
export const chatService = {
  listar: (page = 0, size = 50, opciones) => api.get(`/conversaciones?page=${page}&size=${size}`, opciones),
  /** Amigos mutuos a quienes se puede escribir, filtrados por nombre/usuario. */
  candidatos: (q, opciones) => api.get(`/conversaciones/candidatos?q=${encodeURIComponent(q)}&size=10`, opciones),
  obtener: (id, opciones) => api.get(`/conversaciones/${id}`, opciones),
  /** Obtiene o crea la conversación con un amigo. */
  iniciar: (usuarioId) => api.post('/conversaciones', { usuarioId }),
  mensajes(id, { antesDe, despuesDe, tamanio, cambiosDesde } = {}, opciones) {
    const consulta = new URLSearchParams()
    if (antesDe) consulta.set('antesDe', antesDe)
    if (despuesDe) consulta.set('despuesDe', despuesDe)
    if (tamanio) consulta.set('tamanio', String(tamanio))
    if (cambiosDesde) consulta.set('cambiosDesde', cambiosDesde)
    const texto = consulta.toString()
    return api.get(`/conversaciones/${id}/mensajes${texto ? `?${texto}` : ''}`, opciones)
  },
  /** Elimina un mensaje: `alcance` 'todos' devuelve la lápida (200); 'mi' lo oculta solo para mí (204, `null`). */
  eliminar: (id, mensajeId, alcance) => api.delete(`/conversaciones/${id}/mensajes/${mensajeId}?alcance=${alcance}`),
  enviar: (id, texto) => api.post(`/conversaciones/${id}/mensajes`, { texto }),
  /**
   * Comparte un evento por mensaje privado con hasta 7 amigos: `{ enviados: [{usuarioId, conversacionId}], noEnviados }`.
   * `texto` es opcional (sin texto o en blanco no se envía).
   */
  compartirEvento(publicacionId, destinatarios, texto) {
    const cuerpo = { destinatarios }
    if (typeof texto === 'string' && texto.trim()) cuerpo.texto = texto
    return api.post(`/publicaciones/${publicacionId}/compartir`, cuerpo)
  },
  /** Avisa "estoy escribiendo" (el servidor lo recuerda ~5 s en memoria). */
  escribiendo: (id) => api.post(`/conversaciones/${id}/escribiendo`),
  async marcarLeidos(id) {
    const respuesta = await api.post(`/conversaciones/${id}/leidos`)
    return respuesta?.cantidad ?? 0
  },
  async noLeidos(opciones) {
    const respuesta = await api.get('/conversaciones/no-leidos', opciones)
    return respuesta?.cantidad ?? 0
  },
}
