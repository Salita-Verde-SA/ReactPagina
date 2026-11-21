import { api } from './api'
import { armarQuery } from './eventosService'

export function obtenerLugar(id, opciones) {
  return api.get(`/lugares/${encodeURIComponent(id)}`, opciones)
}

/** Próximos eventos de un lugar (página; `page` desde 0). */
export function proximosEventosDeLugar(id, page = 0, opciones) {
  return api.get(`/lugares/${encodeURIComponent(id)}/publicaciones${armarQuery({ page })}`, opciones)
}

/** Todos los lugares del gerente autenticado (array, no página). */
export function misLugares(opciones) {
  return api.get('/lugares/mios', opciones)
}

export function crearLugar(datos) {
  return api.post('/lugares', datos)
}

export function actualizarLugar(id, datos) {
  return api.put(`/lugares/${encodeURIComponent(id)}`, datos)
}

/** Sube el comprobante de domicilio de un lugar (PDF o imagen) para su verificación. */
export function subirComprobanteLugar(id, archivo) {
  const formData = new FormData()
  formData.append('archivo', archivo)
  return api.post(`/lugares/${encodeURIComponent(id)}/comprobante-domicilio`, formData)
}
