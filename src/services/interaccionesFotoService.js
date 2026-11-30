import { api } from './api'
import { armarQuery } from './eventosService'

const enc = encodeURIComponent
const base = (duenioId, fotoId) => `/usuarios/${enc(duenioId)}/fototeca/fotos/${enc(fotoId)}`

/**
 * Me gusta y comentarios de las fotos de la Fototeca. La puerta de acceso (404/403) la decide el servidor en cada
 * petición con la misma regla que la imagen; aquí no se filtra nada. `duenioId` es el dueño de la foto.
 */
export const InteraccionesFotoService = {
  /** `{ meGusta, comentariosCerrados, amigosMeGusta: { muestra, cantidad }, meGustaCantidad?, comentarios? }`. */
  interacciones: (duenioId, fotoId, opciones) => api.get(`${base(duenioId, fotoId)}/interacciones`, opciones),

  /** `{ meGusta, cantidad? }` (la cantidad solo la recibe el dueño). */
  darMeGusta: (duenioId, fotoId, opciones) => api.put(`${base(duenioId, fotoId)}/me-gusta`, undefined, opciones),
  quitarMeGusta: (duenioId, fotoId, opciones) => api.delete(`${base(duenioId, fotoId)}/me-gusta`, opciones),

  /** Quiénes dieron me gusta (solo el dueño; 404 para cualquier otro). */
  personasMeGusta: (duenioId, fotoId, params = {}, opciones) =>
    api.get(`${base(duenioId, fotoId)}/me-gusta/personas${armarQuery(params)}`, opciones),

  /** `{ contenido (más nuevos primero), siguiente, cerrados }`; `antesDe` = cursor `siguiente`. */
  comentarios: (duenioId, fotoId, params = {}, opciones) =>
    api.get(`${base(duenioId, fotoId)}/comentarios${armarQuery(params)}`, opciones),
  comentar: (duenioId, fotoId, texto, opciones) => api.post(`${base(duenioId, fotoId)}/comentarios`, { texto }, opciones),
  borrarComentario: (duenioId, fotoId, comentarioId, opciones) =>
    api.delete(`${base(duenioId, fotoId)}/comentarios/${enc(comentarioId)}`, opciones),

  /** Solo la dueña, sobre su propia foto (sin id de persona en la ruta). */
  cerrarComentarios: (fotoId, cerrados, opciones) =>
    api.patch(`/usuarios/me/fototeca/fotos/${enc(fotoId)}/interacciones`, { comentariosCerrados: cerrados }, opciones),
}
