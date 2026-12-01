import { etiquetaGenero, generoDelCatalogo, GRUPO_GENERO } from './catalogos'

/** Géneros del evento como slugs: `generos` o, en un dato viejo, su único `genero`. */
export function generosDelEvento(evento) {
  if (Array.isArray(evento?.generos) && evento.generos.length > 0) return evento.generos.filter((g) => typeof g === 'string' && g.trim())
  return typeof evento?.genero === 'string' && evento.genero.trim() ? [evento.genero.trim()] : []
}

/** El primer género que describe música o estilo (no "mixto" ni "variado"), para buscar eventos parecidos. */
export function generoPrincipal(evento) {
  return generosDelEvento(evento).find((g) => generoDelCatalogo(g)?.grupo !== GRUPO_GENERO.ESPECIAL) ?? null
}

/** Hasta `maximo` etiquetas visibles y cuántos géneros quedan afuera ("+n"). */
export function chipsGeneros(evento, maximo = 2) {
  const todos = generosDelEvento(evento)
  return { visibles: todos.slice(0, maximo).map(etiquetaGenero), resto: Math.max(0, todos.length - maximo) }
}
