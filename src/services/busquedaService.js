import { api } from './api'
import { armarQuery } from './eventosService'

/**
 * Búsqueda unificada: `{ eventos, lugares, personas }` (hasta `limite` de cada uno; `personas` solo con sesión).
 * `opciones.signal` permite abortar la petición.
 */
export function buscarTodo(q, limite = 5, opciones) {
  return api.get(`/buscar${armarQuery({ q, limite })}`, opciones)
}
