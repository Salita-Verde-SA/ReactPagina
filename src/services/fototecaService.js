import { api, construirUrl } from './api'
import { armarQuery } from './eventosService'

const enc = encodeURIComponent

/**
 * Fototeca. La privacidad (404/403, sección oculta) la decide el servidor en cada petición, también la de cada
 * imagen: la `src` de una foto es una ruta autorizada que viaja con la cookie de sesión (sin token en la URL).
 */
export const FototecaService = {
  /** `{ titulo, cantidad, maximo, fotos }` propia, con todas las fotos en orden. */
  mia: (opciones) => api.get('/usuarios/me/fototeca', opciones),

  /** Página `{ contenido, ... }` de las fotos de otra persona (403 si no comparte su actividad, 404 si no existe). */
  deUsuario: (usuarioId, params = {}, opciones) =>
    api.get(`/usuarios/${enc(usuarioId)}/fototeca${armarQuery(params)}`, opciones),

  /** Sube una foto con progreso (`onProgreso(0..1)`) y cancelación (`signal`). Devuelve la foto creada. */
  subir: (archivo, leyenda, { onProgreso, signal } = {}) => {
    const formulario = new FormData()
    formulario.append('archivo', archivo)
    if (leyenda) formulario.append('leyenda', leyenda)
    return api.subirConProgreso('/usuarios/me/fototeca/fotos', formulario, { onProgreso, signal })
  },

  /** Reemplaza la imagen de una foto propia (editor). Conserva id, leyenda y posición; devuelve la foto con `url?v=`. */
  reemplazarImagen: (fotoId, archivo, { onProgreso, signal } = {}) => {
    const formulario = new FormData()
    formulario.append('archivo', archivo)
    return api.subirConProgreso(`/usuarios/me/fototeca/fotos/${enc(fotoId)}/imagen`, formulario, {
      onProgreso,
      signal,
      metodo: 'PUT',
    })
  },

  /** `null` o texto en blanco borran la leyenda. */
  cambiarLeyenda: (fotoId, leyenda, opciones) =>
    api.patch(`/usuarios/me/fototeca/fotos/${enc(fotoId)}`, { leyenda }, opciones),

  borrar: (fotoId, opciones) => api.delete(`/usuarios/me/fototeca/fotos/${enc(fotoId)}`, opciones),

  /** Título (opcional, máx. 40) del álbum `indice` (las fotos van de a 10). Devuelve `{ titulosAlbumes }`. */
  titularAlbum: (indice, titulo, opciones) =>
    api.patch(`/usuarios/me/fototeca/albumes/${enc(indice)}`, { titulo }, opciones),

  /** Siempre la lista completa de ids de las fotos propias, en el orden deseado. */
  guardarOrden: (ids, opciones) => api.put('/usuarios/me/fototeca/orden', { ids }, opciones),

  /** `src` de una foto: el servidor manda `/api/...`; se quita el prefijo y se arma con la base de la API. */
  urlFoto: (foto) => construirUrl(foto.url.replace(/^\/api(?=\/)/, '')),
}
