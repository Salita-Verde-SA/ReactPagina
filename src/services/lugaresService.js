import { api } from './api'
import { armarQuery } from './eventosService'

/** Lugares activos (página pública; `size` opcional). */
export function listarLugares(params = {}, opciones) {
  return api.get(`/lugares${armarQuery(params)}`, opciones)
}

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

/** Lugares pendientes de verificación (solo ADMIN; página, `page` desde 0). */
export function lugaresPendientes(page = 0, opciones) {
  return api.get(`/lugares/pendientes${armarQuery({ page })}`, opciones)
}

/**
 * Marca un lugar como verificado (solo ADMIN). Con `ubicacion` (`{ enlaceMapa }` o `{ latitud, longitud }` y, opcional,
 * `direccionNormalizada`) también confirma dónde queda; sin ella la ubicación queda pendiente.
 */
export function verificarLugar(id, ubicacion) {
  const ruta = `/lugares/${encodeURIComponent(id)}/verificar`
  return ubicacion ? api.patch(ruta, ubicacion) : api.patch(ruta)
}

/** Verifica o corrige solo la ubicación de un lugar (solo ADMIN), sin tocar si está verificado. */
export function verificarUbicacionLugar(id, ubicacion) {
  return api.patch(`/lugares/${encodeURIComponent(id)}/ubicacion`, ubicacion)
}

/** Lugares verificados cuya ubicación falta confirmar o dejó de valer (solo ADMIN; página). */
export function ubicacionesPendientes(page = 0, opciones) {
  return api.get(`/lugares/ubicaciones-pendientes${armarQuery({ page })}`, opciones)
}

const formularioConArchivo = (archivo) => {
  const formulario = new FormData()
  formulario.append('archivo', archivo)
  return formulario
}

/** Sube o reemplaza el logo (el servidor borra el anterior). */
export function subirLogoLugar(id, archivo, opciones) {
  return api.subirConProgreso(`/lugares/${encodeURIComponent(id)}/logo`, formularioConArchivo(archivo), opciones)
}

export function quitarLogoLugar(id) {
  return api.delete(`/lugares/${encodeURIComponent(id)}/logo`)
}

/** Agrega una foto al lugar (máximo 8). */
export function subirFotoLugar(id, archivo, opciones) {
  return api.subirConProgreso(`/lugares/${encodeURIComponent(id)}/fotos`, formularioConArchivo(archivo), opciones)
}

/** El orden completo de las fotos del lugar (permutación exacta). */
export function ordenarFotosLugar(id, imagenes) {
  return api.put(`/lugares/${encodeURIComponent(id)}/fotos/orden`, { imagenes })
}

export function quitarFotoLugar(id, nombre) {
  return api.delete(`/lugares/${encodeURIComponent(id)}/fotos/${encodeURIComponent(nombre)}`)
}

/** Sube o reemplaza el video del lugar (MP4/WebM); `duracion` en segundos, ya verificada en el cliente. */
export function subirVideoLugar(id, archivo, duracion) {
  const formData = new FormData()
  formData.append('archivo', archivo)
  formData.append('duracion', String(duracion))
  return api.post(`/lugares/${encodeURIComponent(id)}/video`, formData)
}

export function borrarVideoLugar(id) {
  return api.delete(`/lugares/${encodeURIComponent(id)}/video`)
}

/** `{ van, fueron }`: amigos que van a eventos del lugar y que fueron (agregado; requiere sesión). */
export function amigosEnLugar(id, opciones) {
  return api.get(`/lugares/${encodeURIComponent(id)}/amigos`, opciones)
}

/** `{ siguiendo, seguidores }` propio de un lugar (requiere sesión; el conteo también es público en el lugar). */
export function relacionLugar(id, opciones) {
  return api.get(`/lugares/${encodeURIComponent(id)}/relacion`, opciones)
}

/** Seguir un lugar (directo, idempotente). */
export function seguirLugar(id) {
  return api.post(`/lugares/${encodeURIComponent(id)}/seguimiento`)
}

export function dejarDeSeguirLugar(id) {
  return api.delete(`/lugares/${encodeURIComponent(id)}/seguimiento`)
}

/** Lugares que sigue la persona autenticada (página). */
export function lugaresSeguidosPropios(params = {}, opciones) {
  return api.get(`/usuarios/me/lugares-seguidos${armarQuery(params)}`, opciones)
}

export { urlVideoLugar } from '../utils/video'
