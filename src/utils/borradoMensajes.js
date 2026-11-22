/** Borrado de mensajes del chat: reglas puras de interfaz. El servidor decide siempre (ventana y autoría). */

/**
 * ¿Ofrecer "Eliminar para todos"? Mensaje propio, no eliminado y con `borrableHasta` todavía vigente según la hora
 * del servidor (`ahoraServidor` en ms). Es solo UX: si el servidor discrepa responde 409 y el cambio se revierte.
 */
export function puedeEliminarParaTodos(mensaje, usuarioId, ahoraServidor) {
  if (!mensaje || mensaje.eliminado || mensaje.autorId !== usuarioId || !mensaje.borrableHasta) return false
  return ahoraServidor <= Date.parse(mensaje.borrableHasta)
}

/** Lápida de un mensaje: sin texto ni ventana. No muta el original. */
export function aLapida(mensaje) {
  return { ...mensaje, eliminado: true, texto: null, borrableHasta: null }
}

/** Convierte en lápida los mensajes cargados cuyo id viene en `ids`; ignora el resto. Idempotente. */
export function aplicarEliminados(mensajes, ids) {
  if (!ids || ids.length === 0) return mensajes
  const conjunto = new Set(ids)
  let cambio = false
  const resultado = mensajes.map((m) => {
    if (!conjunto.has(m.id) || m.eliminado) return m
    cambio = true
    return aLapida(m)
  })
  return cambio ? resultado : mensajes
}
