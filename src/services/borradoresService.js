import { api, construirUrl } from './api'

const BASE = '/usuarios/me/fototeca/borradores'
const enc = encodeURIComponent
const sinApi = (ruta) => construirUrl(ruta.replace(/^\/api(?=\/)/, ''))

/**
 * Borradores de la Fototeca: solo del autenticado (el servidor no tiene ninguna ruta con el id de otra persona y un
 * borrador ajeno es 404). La imagen y la miniatura viajan por rutas propias con la cookie de sesión, sin caché.
 */
export const BorradoresService = {
  /** `{ borradores: [{ id, estado, ancho, alto, imagen, miniatura, creado, actualizado }], maximo }`. */
  listar: (opciones) => api.get(BASE, opciones),

  /** Crea un borrador: `imagen` (original reducido a 2048 px), `miniatura` opcional y `estado` (objeto JSON). */
  crear: ({ imagen, miniatura, estado }, { onProgreso, signal } = {}) => {
    const formulario = new FormData()
    formulario.append('imagen', imagen)
    if (miniatura) formulario.append('miniatura', miniatura)
    formulario.append('estado', JSON.stringify(estado))
    return api.subirConProgreso(BASE, formulario, { onProgreso, signal })
  },

  /** Cambia el estado y/o la imagen (y miniatura) de un borrador; solo se envía lo que se pasa. */
  actualizar: (id, { imagen, miniatura, estado } = {}, { onProgreso, signal } = {}) => {
    const formulario = new FormData()
    if (imagen) formulario.append('imagen', imagen)
    if (miniatura) formulario.append('miniatura', miniatura)
    if (estado !== undefined) formulario.append('estado', JSON.stringify(estado))
    return api.subirConProgreso(`${BASE}/${enc(id)}`, formulario, { onProgreso, signal, metodo: 'PUT' })
  },

  borrar: (id, opciones) => api.delete(`${BASE}/${enc(id)}`, opciones),

  urlImagen: (borrador) => sinApi(borrador.imagen),
  /** La miniatura; sin ella, la propia imagen. */
  urlMiniatura: (borrador) => sinApi(borrador.miniatura ?? borrador.imagen),
}
