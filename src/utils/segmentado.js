/**
 * Índice de la pestaña a seleccionar según la tecla pulsada (patrón ARIA tabs con activación automática).
 * Flechas: circular en ambos sentidos; Home/End: primera/última; otra tecla conserva el índice.
 */
export function indiceSiguiente(actual, total, tecla) {
  if (total <= 0) return 0
  switch (tecla) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (actual + 1) % total
    case 'ArrowLeft':
    case 'ArrowUp':
      return (actual - 1 + total) % total
    case 'Home':
      return 0
    case 'End':
      return total - 1
    default:
      return actual
  }
}
