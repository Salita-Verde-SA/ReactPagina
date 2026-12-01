import { api } from './api'

/** Arma `?a=1&b=2` omitiendo valores vacíos (null, undefined, ''); conserva 0 y false. */
export function armarQuery(params = {}) {
  const partes = Object.entries(params)
    .filter(([, valor]) => valor !== undefined && valor !== null && String(valor).trim() !== '')
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(valor)}`)
  return partes.length ? `?${partes.join('&')}` : ''
}

/** Búsqueda pública paginada: devuelve `{ contenido, pagina, tamanio, totalElementos, totalPaginas }`. */
export function buscarEventos(filtros = {}, opciones) {
  return api.get(`/publicaciones${armarQuery(filtros)}`, opciones)
}

export function obtenerEvento(id, opciones) {
  return api.get(`/publicaciones/${encodeURIComponent(id)}`, opciones)
}

/** Eventos del gerente autenticado (página). */
export function misEventos(params = {}, opciones) {
  return api.get(`/publicaciones/mias${armarQuery(params)}`, opciones)
}

export function crearEvento(datos) {
  return api.post('/publicaciones', datos)
}

export function actualizarEvento(id, datos) {
  return api.put(`/publicaciones/${encodeURIComponent(id)}`, datos)
}

export function eliminarEvento(id) {
  return api.delete(`/publicaciones/${encodeURIComponent(id)}`)
}

export function subirPortada(id, archivo) {
  const formData = new FormData()
  formData.append('archivo', archivo)
  return api.post(`/publicaciones/${encodeURIComponent(id)}/portada`, formData)
}

// ---- Asistente de creación: borradores, publicar y fotos del evento ----

const enc = encodeURIComponent

/** Crea un borrador vacío en un lugar propio y verificado (hereda los géneros del lugar). */
export function crearBorrador(lugarId) {
  return api.post('/publicaciones/borradores', { lugarId })
}

/** Guardado parcial del borrador: lo que no se envía no se toca. */
export function guardarBorrador(id, cambios) {
  return api.patch(`/publicaciones/${enc(id)}/borrador`, cambios)
}

/** Publica un borrador completo. Si falta algo, el 400 trae `campos` y `paso` (1 fotos, 2 datos, 3 entradas). */
export function publicarBorrador(id) {
  return api.post(`/publicaciones/${enc(id)}/publicar`)
}

/** Sube una foto al final de la lista del evento (máximo 10), con progreso y cancelación. */
export function subirFotoEvento(id, archivo, { onProgreso, signal } = {}) {
  const formulario = new FormData()
  formulario.append('archivo', archivo)
  return api.subirConProgreso(`/publicaciones/${enc(id)}/imagenes`, formulario, { onProgreso, signal })
}

/** El orden completo de las fotos (permutación exacta de los nombres actuales); la primera es la portada. */
export function ordenarFotosEvento(id, imagenes) {
  return api.put(`/publicaciones/${enc(id)}/imagenes/orden`, { imagenes })
}

export function eliminarFotoEvento(id, nombre) {
  return api.delete(`/publicaciones/${enc(id)}/imagenes/${enc(nombre)}`)
}
