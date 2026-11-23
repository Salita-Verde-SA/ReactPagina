/**
 * Secciones del perfil: catálogo (títulos e íconos), orden por defecto y operaciones puras para "Organizar perfil".
 * El servidor es la fuente de verdad del orden y la visibilidad; esto solo describe y edita listas `{ tipo, visible }`.
 */

export const TIPOS_SECCION = [
  'PROXIMAS',
  'FUI',
  'LUGARES_SEGUIDOS',
  'LUGARES_FRECUENTES',
  'SALIDAS_ME_GUSTAN',
  'MIS_GENEROS',
  'FOTOTECA',
]

export const CATALOGO = {
  PROXIMAS: { titulo: 'Próximas salidas', icono: 'calendario' },
  FUI: { titulo: 'Fui', icono: 'check' },
  LUGARES_SEGUIDOS: { titulo: 'Lugares que sigo', icono: 'pin' },
  LUGARES_FRECUENTES: { titulo: 'Lugares donde más fui', icono: 'edificio' },
  SALIDAS_ME_GUSTAN: { titulo: 'Salidas que me gustan', icono: 'corazon' },
  MIS_GENEROS: { titulo: 'Mis géneros', icono: 'musica' },
  FOTOTECA: { titulo: 'Fototeca', icono: 'imagen' },
}

/** Mismo orden y visibilidad que el servidor: las dos secciones antes privadas arrancan ocultas. */
export function porDefecto() {
  return TIPOS_SECCION.map((tipo) => ({ tipo, visible: tipo !== 'SALIDAS_ME_GUSTAN' && tipo !== 'MIS_GENEROS' }))
}

/** Mueve el elemento `indice` en `delta` posiciones (±1). En los bordes devuelve una copia igual; no muta. */
export function moverSeccion(lista, indice, delta) {
  const destino = indice + delta
  if (indice < 0 || indice >= lista.length || destino < 0 || destino >= lista.length) return lista.map((s) => ({ ...s }))
  const copia = lista.map((s) => ({ ...s }))
  const [movida] = copia.splice(indice, 1)
  copia.splice(destino, 0, movida)
  return copia
}

export function alternarVisible(lista, tipo) {
  return lista.map((s) => (s.tipo === tipo ? { ...s, visible: !s.visible } : { ...s }))
}

/** Posición (base 1) de un tipo en la lista; 0 si no está. */
export function posicionDe(lista, tipo) {
  return lista.findIndex((s) => s.tipo === tipo) + 1
}
