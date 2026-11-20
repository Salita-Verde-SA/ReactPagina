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
