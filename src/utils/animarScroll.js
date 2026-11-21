/** Desplazamiento horizontal animado con easing (carruseles): lento al arrancar y al frenar, suave en el medio. */

export const DURACION_SCROLL = 650

/** Curva cúbica de entrada y salida; `t` se acota a [0, 1]. */
export function easeInOutCubic(t) {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}

/** Punto de encaje (scroll-snap) más cercano al destino deseado, acotado a [0, maximo]. */
export function destinoAlineado(posiciones, deseado, maximo) {
  const acotar = (v) => Math.min(maximo, Math.max(0, v))
  if (!posiciones.length) return acotar(deseado)
  const objetivo = acotar(deseado)
  // El final del scroll cuenta como punto de encaje aunque la última tarjeta no pueda alinearse al borde.
  const candidatos = [...posiciones.filter((p) => p <= maximo), maximo]
  return acotar(candidatos.reduce((mejor, p) => (Math.abs(p - objetivo) < Math.abs(mejor - objetivo) ? p : mejor)))
}

/**
 * Destino de una flecha: un ancho visible (`ancho`) desde `base` en el `sentido` (1 o -1), alineado a una tarjeta,
 * acotado a [0, maximo] y garantizando avance (nunca devuelve `base`).
 */
export function siguienteDestino(posiciones, base, ancho, maximo, sentido) {
  const d = destinoAlineado(posiciones, base + sentido * ancho, maximo)
  if (sentido > 0 && d <= base + 1) return Math.min(maximo, posiciones.find((p) => p > base + 1) ?? maximo)
  if (sentido < 0 && d >= base - 1) return Math.max(0, [...posiciones].reverse().find((p) => p < base - 1) ?? 0)
  return d
}

/**
 * Anima `el.scrollLeft` hasta `destino`. Mientras dura apaga el scroll-snap y el scroll-behavior nativo
 * (si no pelearían con la animación) y los restaura al terminar o al cancelar.
 * Con `reducido` salta directo. Devuelve `{ cancelar }`.
 */
export function animarScroll(el, destino, { duracion = DURACION_SCROLL, reducido = false, alTerminar } = {}) {
  const inicio = el.scrollLeft
  if (reducido || duracion <= 0 || inicio === destino) {
    el.scrollLeft = destino
    alTerminar?.()
    return { cancelar() {} }
  }

  const { scrollSnapType, scrollBehavior } = el.style
  el.style.scrollSnapType = 'none'
  el.style.scrollBehavior = 'auto'

  let id = null
  let activo = true
  const finalizar = () => {
    if (!activo) return false
    activo = false
    if (id !== null) cancelAnimationFrame(id)
    el.style.scrollSnapType = scrollSnapType
    el.style.scrollBehavior = scrollBehavior
    return true
  }

  const t0 = performance.now()
  const cuadro = () => {
    if (!activo) return
    const progreso = (performance.now() - t0) / duracion
    if (progreso >= 1) {
      el.scrollLeft = destino
      if (finalizar()) alTerminar?.()
      return
    }
    el.scrollLeft = inicio + (destino - inicio) * easeInOutCubic(progreso)
    id = requestAnimationFrame(cuadro)
  }
  id = requestAnimationFrame(cuadro)

  return { cancelar: finalizar }
}
