/** Opciones del combobox de búsqueda universal: grupos, orden plano y destino de cada una. */

export const GRUPOS = [
  { tipo: 'persona', clave: 'personas', titulo: 'Personas', etiqueta: 'Persona' },
  { tipo: 'lugar', clave: 'lugares', titulo: 'Lugares', etiqueta: 'Lugar' },
  { tipo: 'evento', clave: 'eventos', titulo: 'Eventos', etiqueta: 'Evento' },
]

export function destinoDe(tipo, item) {
  if (tipo === 'persona') return `/perfil/${encodeURIComponent(item.username)}`
  if (tipo === 'lugar') return `/lugar/${encodeURIComponent(item.id)}`
  return `/evento/${encodeURIComponent(item.id)}`
}

/** Ruta de "Ver todos los resultados" para el texto dado. */
export function rutaVerTodos(q) {
  return `/buscar?${new URLSearchParams({ q: q.trim(), tipo: 'todo' }).toString()}`
}

/**
 * `{ grupos: [{ ...grupo, items: [{ tipo, item, indice, destino }] }], planas }`: solo grupos con resultados,
 * en orden Personas, Lugares, Eventos; `indice` es la posición en `planas` (la navegación con flechas).
 */
export function armarOpciones(resultados) {
  const planas = []
  const grupos = []
  for (const grupo of GRUPOS) {
    const lista = resultados?.[grupo.clave] ?? []
    if (lista.length === 0) continue
    const items = lista.map((item) => {
      const opcion = { tipo: grupo.tipo, item, indice: planas.length, destino: destinoDe(grupo.tipo, item) }
      planas.push(opcion)
      return opcion
    })
    grupos.push({ ...grupo, items })
  }
  return { grupos, planas }
}

/** Texto accesible de un resultado: "Persona: Ana, @ana". */
export function etiquetaResultado(tipo, item) {
  const etiqueta = GRUPOS.find((g) => g.tipo === tipo).etiqueta
  if (tipo === 'persona') return `${etiqueta}: ${item.nombre || item.username}, @${item.username}${item.privada ? ', cuenta privada' : ''}`
  if (tipo === 'lugar') return `${etiqueta}: ${item.nombre}`
  return `${etiqueta}: ${item.titulo}`
}
