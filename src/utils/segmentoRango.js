/**
 * Tramo coloreado de un control deslizante, en porcentaje de la pista: va del punto de partida al valor. Si el rango
 * cruza el cero (exposición, temperatura, enderezar...) parte del centro; si no (zoom, grano, viñeta) parte del inicio.
 * `neutro` es el valor de reposo; con un rango bipolar el origen es la posición de ese neutro.
 */
export function segmentoRango(valor, min, max, neutro = 0) {
  const pct = (v) => ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 100
  const origen = min < 0 && max > 0 ? pct(neutro) : 0
  const actual = pct(valor)
  return { desde: Math.min(origen, actual), hasta: Math.max(origen, actual) }
}
