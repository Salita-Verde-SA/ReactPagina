/**
 * Historial de deshacer/rehacer del editor de fotos (funciones puras, inmutables). Los cambios seguidos de la misma
 * `clave` dentro de `ventana` ms (arrastrar un control, mover el marco) se agrupan en un solo paso.
 */

const MAXIMO_PASOS = 50
const VENTANA_MS = 700

export const historialNuevo = (estado) => ({ pasado: [], presente: estado, futuro: [], clave: null, hora: 0 })

export const puedeDeshacer = (h) => h.pasado.length > 0
export const puedeRehacer = (h) => h.futuro.length > 0

/** Anota `estado` como el nuevo presente. Misma referencia que el presente = nada que anotar. */
export function registrar(h, estado, { clave = null, ahora = 0, ventana = VENTANA_MS } = {}) {
  if (estado === h.presente) return h
  const agrupa = Boolean(clave) && clave === h.clave && ahora - h.hora < ventana
  const pasado = agrupa ? h.pasado : [...h.pasado, h.presente].slice(-MAXIMO_PASOS)
  return { pasado, presente: estado, futuro: [], clave, hora: ahora }
}

export function deshacer(h) {
  if (!puedeDeshacer(h)) return h
  return {
    pasado: h.pasado.slice(0, -1),
    presente: h.pasado[h.pasado.length - 1],
    futuro: [h.presente, ...h.futuro],
    clave: null,
    hora: 0,
  }
}

export function rehacer(h) {
  if (!puedeRehacer(h)) return h
  return {
    pasado: [...h.pasado, h.presente],
    presente: h.futuro[0],
    futuro: h.futuro.slice(1),
    clave: null,
    hora: 0,
  }
}
