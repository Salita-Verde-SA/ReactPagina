/**
 * Enlace de una notificación de comentario: `/perfil?foto=<id>&comentario=<cid>` (resalta ese comentario) o
 * `?foto=<id>&comentarios=1` (el comentario ya no se puede resolver: solo se abren los comentarios). Devuelve
 * `{ resaltar }` (con `resaltar: null` si no hay id) o `null` si el enlace no pide abrir comentarios.
 */
export function comentarioDeEnlace(parametros) {
  const id = parametros.get('comentario')
  if (id) return { resaltar: id }
  return parametros.get('comentarios') === '1' ? { resaltar: null } : null
}

/** Enlace de una notificación de foto (me gusta o comentario) al visor, con el comentario si se conoce. */
export function enlaceNotificacionFoto(n) {
  const base = `/perfil?foto=${encodeURIComponent(n.foto.id)}`
  if (n.tipo !== 'COMENTARIO_FOTO') return base
  return n.comentarioId ? `${base}&comentario=${encodeURIComponent(n.comentarioId)}` : `${base}&comentarios=1`
}
