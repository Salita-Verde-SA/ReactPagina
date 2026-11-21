/**
 * Lee custom properties (`--nombre: valor;`) de un bloque CSS por selector y resuelve `var(--x)`.
 * Sin dependencias: pensado para verificar tokens.css en tests (Node).
 */

function sinComentarios(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function escapar(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Declaraciones `--x: v` de los bloques cuyo selector sea exactamente `selector`. */
function declaraciones(css, selector) {
  const limpio = sinComentarios(css)
  const bloques = new RegExp(`(?:^|[}\\s,])${escapar(selector)}\\s*\\{([^}]*)\\}`, 'g')
  const salida = {}
  let m
  while ((m = bloques.exec(limpio))) {
    for (const d of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) salida[d[1]] = d[2].trim()
  }
  return salida
}

/**
 * Devuelve `{ '--nombre': 'valor resuelto' }` del selector dado. Con `selectorBase`, los tokens que el
 * selector no redefine se heredan de la base (como hace la cascada: `body.claro` sobre `:root`).
 */
export function leerTokens(css, selector, selectorBase) {
  const base = selectorBase ? declaraciones(css, selectorBase) : {}
  const propios = declaraciones(css, selector)
  const crudos = { ...base, ...propios }
  const resueltos = {}

  const resolver = (nombre, pila = []) => {
    if (nombre in resueltos) return resueltos[nombre]
    if (pila.includes(nombre)) throw new Error(`Referencia circular entre tokens: ${[...pila, nombre].join(' -> ')}`)
    const valor = crudos[nombre]
    if (valor === undefined) throw new Error(`Token inexistente: ${nombre}`)
    const final = valor.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g, (_, ref, respaldo) => {
      if (ref in crudos) return resolver(ref, [...pila, nombre])
      if (respaldo !== undefined) return respaldo.trim()
      throw new Error(`Token inexistente: ${ref} (usado en ${nombre})`)
    })
    resueltos[nombre] = final
    return final
  }

  const salida = {}
  for (const nombre of Object.keys(crudos)) salida[nombre] = resolver(nombre)
  return salida
}
