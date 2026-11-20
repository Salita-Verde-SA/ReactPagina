/** Breakpoints estándar del proyecto (px). Mantener sincronizados con variables-globales.css. */
export const BREAKPOINTS = { sm: 480, md: 768, lg: 1024 }

/** true si el ancho está por debajo del breakpoint de tablet (layout móvil). */
export function esMovil(ancho = window.innerWidth) {
  return ancho < BREAKPOINTS.md
}
