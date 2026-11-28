/** Funciones puras del chat: fechas, agrupación por día, vistas previas y etiquetas. */
import { chatBorrado, chatEvento, chatLugar, chatPerfil } from './textos'

export const MAX_MENSAJE = 1000
/** Desde cuántos caracteres restantes el compositor muestra el contador. */
export const UMBRAL_CONTADOR = 100

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const dos = (n) => String(n).padStart(2, '0')

const mismoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const clave = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

/** "Hoy", "Ayer", "3 de noviembre" (mismo año) o "31 de diciembre de 2025". */
export function etiquetaDia(iso, ahora = new Date()) {
  const fecha = new Date(iso)
  if (mismoDia(fecha, ahora)) return 'Hoy'
  const ayer = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - 1)
  if (mismoDia(fecha, ayer)) return 'Ayer'
  const base = `${fecha.getDate()} de ${MESES[fecha.getMonth()]}`
  return fecha.getFullYear() === ahora.getFullYear() ? base : `${base} de ${fecha.getFullYear()}`
}

/** Agrupa mensajes (ya en orden cronológico) por día local: `[{ clave, etiqueta, mensajes }]`. */
export function agruparPorDia(mensajes, ahora = new Date()) {
  const grupos = []
  for (const mensaje of mensajes) {
    const k = clave(new Date(mensaje.creado))
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.clave === k) ultimo.mensajes.push(mensaje)
    else grupos.push({ clave: k, etiqueta: etiquetaDia(mensaje.creado, ahora), mensajes: [mensaje] })
  }
  return grupos
}

/** "09:05" (24 h, hora local). */
export function horaMensaje(iso) {
  const d = new Date(iso)
  return `${dos(d.getHours())}:${dos(d.getMinutes())}`
}

/** Fecha corta de la lista: hora si es de hoy, "Ayer" o "5/10". */
export function fechaLista(iso, ahora = new Date()) {
  if (!iso) return ''
  const fecha = new Date(iso)
  if (mismoDia(fecha, ahora)) return horaMensaje(iso)
  const ayer = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - 1)
  if (mismoDia(fecha, ayer)) return 'Ayer'
  return `${fecha.getDate()}/${fecha.getMonth() + 1}`
}

const TEXTOS_COMPARTIDOS = { EVENTO: chatEvento, LUGAR: chatLugar, PERFIL: chatPerfil }

/** `true` si la vista previa es de un evento compartido vigente (no una lápida). */
export function esEventoCompartido(ultimoMensaje) {
  return Boolean(ultimoMensaje) && ultimoMensaje.tipo === 'EVENTO' && !ultimoMensaje.eliminado
}

const ICONOS_COMPARTIDOS = { EVENTO: 'asistire', LUGAR: 'edificio', PERFIL: 'usuario' }

/** Ícono de la vista previa de un evento, lugar o perfil compartido vigente; `null` para cualquier otra cosa. */
export function iconoCompartido(ultimoMensaje) {
  if (!ultimoMensaje || ultimoMensaje.eliminado) return null
  return ICONOS_COMPARTIDOS[ultimoMensaje.tipo] ?? null
}

/**
 * Vista previa del último mensaje; lo propio lleva "Vos: ". Una lápida no lleva texto original ni prefijo y un evento
 * compartido solo dice que se compartió (nunca el título ni el comentario).
 */
export function vistaPreviaLista(ultimoMensaje, usuarioId) {
  if (!ultimoMensaje) return ''
  if (ultimoMensaje.eliminado) {
    return ultimoMensaje.autorId === usuarioId ? chatBorrado.lapidaPropia : chatBorrado.lapidaOtro
  }
  const compartido = TEXTOS_COMPARTIDOS[ultimoMensaje.tipo]
  if (compartido) {
    return ultimoMensaje.autorId === usuarioId ? `Vos: ${compartido.compartiste}` : compartido.teCompartio
  }
  return ultimoMensaje.autorId === usuarioId ? `Vos: ${ultimoMensaje.texto}` : ultimoMensaje.texto
}

/** Nombre accesible del acceso al chat con el total de no leídos. */
export function etiquetaNoLeidos(cantidad) {
  if (!cantidad || cantidad <= 0) return 'Mensajes'
  return `Mensajes, ${cantidad} ${cantidad === 1 ? 'mensaje sin leer' : 'mensajes sin leer'}`
}

/** Texto de la insignia: tope visual 9+. */
export function textoContador(cantidad) {
  return cantidad > 9 ? '9+' : String(cantidad)
}
