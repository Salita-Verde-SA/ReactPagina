import { fototecaInteraccionesTextos as T } from './textos'

const nombreCorto = (persona) => persona?.nombre || persona?.username || ''

/**
 * Texto de la pila de amigos a los que les gustó la foto: "A Ana le gustó", "A Ana y Bruno les gustó" o
 * "A Ana y 4 amigos más les gustó" (`cantidad` es el total de amigos, `muestra` hasta 3 tarjetas). Sin amigos, ''.
 */
export function textoAmigosMeGusta(muestra, cantidad) {
  if (!cantidad || !muestra?.length) return ''
  if (cantidad === 1) return T.pila.uno(nombreCorto(muestra[0]))
  if (cantidad === 2 && muestra.length >= 2) return T.pila.dos(nombreCorto(muestra[0]), nombreCorto(muestra[1]))
  return T.pila.varios(nombreCorto(muestra[0]), cantidad - 1)
}

/** Texto de una notificación de me gusta o comentario de foto ("otros" = demás personas visibles agrupadas). */
export function textoNotificacionFoto({ tipo, otros = 0, actor }) {
  const nombre = nombreCorto(actor)
  if (tipo === 'ME_GUSTA_FOTO') return T.notificacion.meGusta(nombre, otros)
  if (tipo === 'COMENTARIO_FOTO') return T.notificacion.comentario(nombre, otros)
  return ''
}

/** El servidor manda los comentarios más nuevos primero; se leen de arriba hacia abajo, del más viejo al más nuevo. */
export function enOrdenDeLectura(pagina) {
  return [...(pagina ?? [])].reverse()
}
