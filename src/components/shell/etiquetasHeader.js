/** Total de entradas de una lista de ítems del carrito (`{ cantidad }`); ignora lo que no sea numérico. */
export function contarEntradas(items) {
  return (Array.isArray(items) ? items : []).reduce((total, i) => total + (Number(i?.cantidad) || 0), 0)
}

/** Nombre accesible del carrito del header: "Carrito" o "Carrito, N entrada(s)". */
export function etiquetaCarrito(cantidad) {
  if (!(cantidad > 0)) return 'Carrito'
  return `Carrito, ${cantidad} ${cantidad === 1 ? 'entrada' : 'entradas'}`
}
