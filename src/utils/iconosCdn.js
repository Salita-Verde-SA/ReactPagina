/**
 * Clases de íconos de las fuentes CDN retiradas (Boxicons `bx*`, Font Awesome `fa*`, Bootstrap Icons `bi*`).
 * Las usa el test de higiene `src/iconosCdn.test.js`.
 */
const CLASE_CDN = /(?<![\w-])(?:bx|bxs|bxl|fa|fas|far|fab|bi)-[a-z0-9]+(?:-[a-z0-9]+)*/g

/** Devuelve las clases de íconos CDN presentes en un texto fuente, en orden de aparición. */
export function clasesIconoCdn(texto) {
  return texto.match(CLASE_CDN) ?? []
}
