/** Utilidades puras del desplegable de opciones (listbox): filtro, navegación y posición. */

/** Minúsculas y sin marcas diacríticas ("Luján" -> "lujan"). */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Opciones cuyo `nombre` contiene la consulta (sin tildes ni mayúsculas). */
export function filtrarOpciones(opciones, consulta) {
  const q = normalizar(consulta).trim()
  if (!q) return opciones
  return opciones.filter((o) => normalizar(o.nombre).includes(q))
}

/** Mueve el índice activo `delta` posiciones sin dar la vuelta; desde -1 entra por el extremo. */
export function moverIndice(actual, delta, total) {
  if (total <= 0) return -1
  if (actual < 0) return delta > 0 ? 0 : total - 1
  return Math.min(total - 1, Math.max(0, actual + delta))
}

/** Índice de la siguiente opción (cíclica, tras `actual`) cuyo nombre empieza con la letra; -1 si no hay. */
export function indicePorLetra(opciones, letra, actual) {
  const l = normalizar(letra)
  const total = opciones.length
  for (let paso = 1; paso <= total; paso++) {
    const i = (actual + paso + total) % total
    if (normalizar(opciones[i].nombre).startsWith(l)) return i
  }
  return -1
}

const MARGEN = 8
const SEPARACION = 8

/**
 * Posición `fixed` del panel respecto del ancla: debajo por defecto, arriba si abajo no entra y arriba hay más lugar.
 * `ancla` es un DOMRect-like; `panel` el tamaño natural {alto, ancho}; `vista` {ancho, alto}.
 */
export function calcularPosicion(ancla, panel, vista) {
  const abajo = vista.alto - ancla.bottom - SEPARACION - MARGEN
  const arribaEspacio = ancla.top - SEPARACION - MARGEN
  const arriba = panel.alto > abajo && arribaEspacio > abajo
  const ancho = Math.max(panel.ancho, ancla.width)
  const left = Math.max(MARGEN, Math.min(ancla.left, vista.ancho - ancho - MARGEN))
  const base = { left, minWidth: ancla.width, maxHeight: Math.max(120, Math.min(panel.alto, arriba ? arribaEspacio : abajo)), arriba }
  return arriba
    ? { ...base, bottom: vista.alto - ancla.top + SEPARACION }
    : { ...base, top: ancla.bottom + SEPARACION }
}

/**
 * Posición `fixed` de la caja de búsqueda junto al panel: a la derecha si entra (con margen al borde),
 * si no a la izquierda (sin salir del margen izquierdo). Alineada con el borde superior del panel.
 */
export function calcularPosicionLateral(panel, caja, vista) {
  const derecha = panel.right + SEPARACION
  if (derecha + caja.ancho <= vista.ancho - MARGEN) return { left: derecha, top: panel.top, lado: 'derecha' }
  return { left: Math.max(MARGEN, panel.left - SEPARACION - caja.ancho), top: panel.top, lado: 'izquierda' }
}
