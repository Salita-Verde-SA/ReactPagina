/**
 * Iniciales de un nombre para el avatar de respaldo: primera letra de las dos primeras palabras,
 * en mayúscula (locale es). Una sola palabra devuelve su primera letra; vacío o nulo devuelve ''.
 */
export function iniciales(nombre) {
  if (typeof nombre !== 'string') return ''
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => Array.from(palabra)[0].toLocaleUpperCase('es'))
    .join('')
}
