import { api } from './api'
import { armarQuery } from './eventosService'

/**
 * Secciones por categoría del inicio (una sola llamada): `{ tipoLugar, secciones: [{ id, titulo, subtitulo,
 * presentacion, verTodo, eventos, lugares }] }`. Pública; sin `tipoLugar` devuelve el catálogo "Todo".
 */
export function secciones({ tipoLugar, localidad } = {}, opciones) {
  return api.get(`/inicio/secciones${armarQuery({ tipoLugar, localidad })}`, opciones)
}
