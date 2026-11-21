/**
 * Comprobaciones estáticas sobre texto CSS (design D6). Las usa src/css/higieneCss.test.js.
 */

const NOMBRES_DE_COLOR = [
  'white', 'black', 'red', 'green', 'blue', 'gray', 'grey', 'silver', 'orange', 'yellow', 'purple',
  'pink', 'brown', 'navy', 'teal', 'lime', 'maroon', 'gold', 'cyan', 'magenta', 'aqua', 'whitesmoke',
]

function sinComentarios(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** Texto de los bloques de declaraciones (lo que va entre llaves), sin selectores. */
function declaraciones(css) {
  return [...sinComentarios(css).matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]).join('\n')
}

/** Colores literales (hex, rgb(a), hsl(a), nombres) usados como valor de una declaración. */
export function coloresLiterales(css) {
  const encontrados = []
  const valores = [...declaraciones(css).matchAll(/:\s*([^;]+)/g)].map((m) => m[1])
  const nombres = new RegExp(`(?:^|[\\s,(])(${NOMBRES_DE_COLOR.join('|')})(?=$|[\\s,)!])`, 'gi')
  for (const valor of valores) {
    const limpio = valor.replace(/url\([^)]*\)/g, '')
    for (const m of limpio.matchAll(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi)) encontrados.push(m[0])
    for (const m of limpio.matchAll(/\b(?:rgba?|hsla?)\(/gi)) encontrados.push(m[0].toLowerCase())
    for (const m of limpio.matchAll(nombres)) encontrados.push(m[1].toLowerCase())
  }
  return encontrados
}

export function tieneRoot(css) {
  return /:root\s*[{,]/.test(sinComentarios(css))
}

export function tieneOutlineNulo(css) {
  return /outline\s*:\s*(none|0)\b/i.test(sinComentarios(css))
}

export function tieneSelectorClaro(css) {
  return /\.claro\b/.test(sinComentarios(css).replace(/\{[^{}]*\}/g, '{}'))
}
