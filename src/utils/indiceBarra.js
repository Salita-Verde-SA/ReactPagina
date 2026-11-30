/**
 * Índice (0-4) del ítem activo de la barra inferior del celular: Inicio, Buscar, Chat, Carrito, Perfil.
 * Función pura. `buscando` (campo abierto en el header) gana sobre la ruta; -1 = ningún ítem activo.
 */
export function indiceBarraActivo(pathname, buscando) {
  if (buscando) return 1
  if (pathname === '/') return 0
  const empieza = (base) => pathname === base || pathname.startsWith(`${base}/`)
  if (empieza('/mensajes')) return 2
  if (empieza('/carrito')) return 3
  if (empieza('/perfil')) return 4
  return -1
}

const ULTIMO = 4

/** Ítems de los bordes: el desplazamiento no debe rebasar (la gota nunca toca el filo de la píldora). */
export const esExtremoBarra = (indice) => indice === 0 || indice === ULTIMO

/**
 * Lado fijo del estiramiento ('left' | 'right'): en los extremos la gota se estira hacia el centro;
 * en el resto, hacia donde va (el origen es el lado de atrás).
 */
export function origenGota(indice, dir) {
  if (indice === ULTIMO) return 'right'
  if (indice === 0) return 'left'
  return dir > 0 ? 'left' : 'right'
}
