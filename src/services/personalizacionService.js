import { api } from './api'

const enc = encodeURIComponent

/**
 * Personalización de la persona autenticada (qué aprende Rumble de ella) y "No me interesa". Todo es propio: ninguna
 * ruta recibe el id de otra persona.
 */
export const PersonalizacionService = {
  /** `{ pausada, retencionDias, senales, descartes, aprendido: { generos, tiposLugar, localidades, lugares } }`. */
  obtener: (opciones) => api.get('/usuarios/me/personalizacion', opciones),

  /** Pausa (`true`) o reanuda (`false`) el aprendizaje; devuelve el resumen actualizado. */
  pausar: (pausada, opciones) => api.patch('/usuarios/me/personalizacion', { pausada }, opciones),

  /** Borra todo lo que se registró de lo que miraste y buscaste. */
  borrarSenales: (opciones) => api.delete('/usuarios/me/senales', opciones),

  /** Restablece todos los "No me interesa". */
  borrarDescartes: (opciones) => api.delete('/usuarios/me/descartes', opciones),

  /** `{ motivos: [{ codigo, texto }] }` por los que se recomienda un evento (hasta 4). */
  motivos: (eventoId, opciones) => api.get(`/recomendaciones/${enc(eventoId)}/motivos`, opciones),

  noMeInteresa: (eventoId, opciones) => api.post(`/publicaciones/${enc(eventoId)}/no-me-interesa`, undefined, opciones),
  deshacerNoMeInteresa: (eventoId, opciones) => api.delete(`/publicaciones/${enc(eventoId)}/no-me-interesa`, opciones),
}
