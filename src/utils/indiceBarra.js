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
