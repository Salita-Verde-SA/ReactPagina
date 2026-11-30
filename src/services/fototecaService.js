import { api, construirUrl } from './api'
import { armarQuery } from './eventosService'

const enc = encodeURIComponent

/**
 * Fototeca. La privacidad (404/403, sección oculta) la decide el servidor en cada petición, también la de cada
 * imagen: la `src` de una foto es una ruta autorizada que viaja con la cookie de sesión (sin token en la URL).
 */
export const FototecaService = {
  /** `{ titulo, cantidad, maximo, maximoPorAlbum, maximoAlbumes, albumes }` propia, con todos los álbumes en su orden. */
  mia: (opciones) => api.get('/usuarios/me/fototeca', opciones),

  /** `{ titulo, albumes }` de otra persona: solo los álbumes que puede ver (403 sin permiso, 404 si no existe). */
  deUsuario: (usuarioId, opciones) => api.get(`/usuarios/${enc(usuarioId)}/fototeca`, opciones),

  /** Álbum de otra persona con todas sus fotos (404 si no lo puede ver). */
  albumDeUsuario: (usuarioId, albumId, opciones) =>
    api.get(`/usuarios/${enc(usuarioId)}/fototeca/albumes/${enc(albumId)}`, opciones),

  /** `{ albumId }` del álbum de una foto (p. ej. desde una notificación); 404 si no la puede ver. */
  albumDeFoto: (usuarioId, fotoId, opciones) =>
    api.get(`/usuarios/${enc(usuarioId)}/fototeca/fotos/${enc(fotoId)}/album`, opciones),

  /** Álbum propio con todas sus fotos por posición. */
  albumPropio: (albumId, opciones) => api.get(`/usuarios/me/fototeca/albumes/${enc(albumId)}`, opciones),

  /** Mis salidas (asistencias de hoy o anteriores) para elegir a cuál pertenece un álbum. Página `{ contenido, ... }`. */
  salidas: (params = {}, opciones) => api.get(`/usuarios/me/fototeca/salidas${armarQuery(params)}`, opciones),

  /** `{ titulo?, publicacionId?, fecha? }`: 201 con el álbum nuevo o 200 con el que ya había para esa salida. */
  crearAlbum: (cuerpo, opciones) => api.post('/usuarios/me/fototeca/albumes', cuerpo, opciones),

  /** Solo los campos presentes: `titulo`, `portadaFotoId` (null = primera), `publicacionId` (null desvincula), `fecha`. */
  editarAlbum: (albumId, campos, opciones) => api.patch(`/usuarios/me/fototeca/albumes/${enc(albumId)}`, campos, opciones),

  /** Vacío sin opciones; con fotos `{ fotos: 'eliminar' }` o `{ fotos: 'mover', destino }`. */
  eliminarAlbum: (albumId, { fotos, destino } = {}, opciones) =>
    api.delete(`/usuarios/me/fototeca/albumes/${enc(albumId)}${armarQuery({ fotos, destino })}`, opciones),

  /** Siempre la lista completa de ids de los álbumes propios, en el orden deseado. */
  ordenarAlbumes: (ids, opciones) => api.put('/usuarios/me/fototeca/albumes/orden', { ids }, opciones),

  /** La lista completa de ids de las fotos de un álbum, en el orden deseado. */
  ordenarFotos: (albumId, ids, opciones) => api.put(`/usuarios/me/fototeca/albumes/${enc(albumId)}/orden`, { ids }, opciones),

  /** Mueve una foto propia al final de otro álbum propio (409 si el destino tiene 30). */
  moverFoto: (fotoId, albumId, opciones) => api.put(`/usuarios/me/fototeca/fotos/${enc(fotoId)}/album`, { albumId }, opciones),

  /** Sube una foto a un álbum con progreso (`onProgreso(0..1)`) y cancelación (`signal`). Devuelve la foto creada. */
  subir: (archivo, leyenda, { albumId, onProgreso, signal } = {}) => {
    const formulario = new FormData()
    formulario.append('archivo', archivo)
    if (albumId) formulario.append('albumId', albumId)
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

  /** `src` de una foto: el servidor manda `/api/...`; se quita el prefijo y se arma con la base de la API. */
  urlFoto: (foto) => construirUrl(foto.url.replace(/^\/api(?=\/)/, '')),
}
