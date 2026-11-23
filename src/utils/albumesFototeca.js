export const FOTOS_POR_ALBUM = 10
export const MAX_ALBUMES = 3

/**
 * Álbumes de la Fototeca: las fotos (ya en orden de `posicion`) cortadas de a 10, hasta 3. El título es opcional y
 * sigue al índice del álbum (no a las fotos): `titulos[i]` es el del álbum `i`; faltante o en blanco = `null`.
 */
export function agruparEnAlbumes(fotos, titulos = []) {
  const lista = Array.isArray(fotos) ? fotos.slice(0, FOTOS_POR_ALBUM * MAX_ALBUMES) : []
  const albumes = []
  for (let desde = 0; desde < lista.length; desde += FOTOS_POR_ALBUM) {
    const indice = albumes.length
    const crudo = Array.isArray(titulos) ? titulos[indice] : null
    const titulo = typeof crudo === 'string' && crudo.trim() ? crudo.trim() : null
    albumes.push({ indice, titulo, fotos: lista.slice(desde, desde + FOTOS_POR_ALBUM) })
  }
  return albumes
}
