/** Alternativa fija de una sección de categoría cuando choca con la contigua (LUGARES no tiene). */
const ALTERNATIVA = { CARRUSEL: 'BLOQUES', BLOQUES: 'AGENDA', AGENDA: 'CARRUSEL' }

/**
 * Evita dos secciones contiguas con la misma presentación (D10): si chocan, cambia la de categoría a su alternativa.
 * Las secciones fijas (`fija: true`) nunca cambian. Función pura: devuelve una lista nueva.
 */
export function resolverPresentaciones(secciones) {
  const lista = secciones.map((s) => ({ ...s }))
  // Cada cambio puede crear otro choque con la vecina siguiente: se repite hasta que no haya (con tope).
  for (let pasada = 0; pasada <= lista.length * 3; pasada += 1) {
    let cambio = false
    for (let i = 1; i < lista.length; i += 1) {
      const anterior = lista[i - 1]
      const actual = lista[i]
      if (anterior.presentacion !== actual.presentacion) continue
      const candidata = [actual, anterior].find((s) => !s.fija && ALTERNATIVA[s.presentacion])
      if (candidata) {
        candidata.presentacion = ALTERNATIVA[candidata.presentacion]
        cambio = true
      }
    }
    if (!cambio) break
  }
  return lista
}
