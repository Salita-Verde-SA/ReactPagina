import { api } from './api'

/**
 * Secciones por categoría del inicio (una sola llamada): `{ tipoLugar, secciones: [{ id, titulo, subtitulo,
 * presentacion, verTodo, eventos, lugares }] }`. Pública; sin `tipoLugar` devuelve el catálogo "Todo".
 */
export function secciones({ tipoLugar, localidad } = {}, opciones) {
  const partes = Object.entries({ tipoLugar, localidad })
    .filter(([, valor]) => valor !== undefined && valor !== null && String(valor).trim() !== '')
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(valor)}`)
  return api.get(`/inicio/secciones${partes.length ? `?${partes.join('&')}` : ''}`, opciones)
}
