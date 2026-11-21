/** Estado de un paso respecto del paso actual: 'completado' | 'actual' | 'pendiente'. */
export function estadoPaso(indice, actual) {
  if (indice < actual) return 'completado'
  if (indice === actual) return 'actual'
  return 'pendiente'
}
