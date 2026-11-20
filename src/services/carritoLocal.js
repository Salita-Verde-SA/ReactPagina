/**
 * Carrito local (solo navegador) hasta que la Fase 4 lo mueva al servidor.
 * Cada ítem: `{ publicacionId, tipoEntrada, cantidad }`. Persistido en `localStorage` bajo `carrito:v1`.
 */

const CLAVE = 'carrito:v1'

export function leer() {
  try {
    const crudo = localStorage.getItem(CLAVE)
    if (!crudo) return []
    const datos = JSON.parse(crudo)
    return Array.isArray(datos) ? datos : []
  } catch {
    return []
  }
}

function guardar(items) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(items))
  } catch {
    // Almacenamiento no disponible: el carrito simplemente no persiste.
  }
}

/** Agrega un ítem; si ya existe el mismo evento + tipo de entrada, suma las cantidades. */
export function agregar({ publicacionId, tipoEntrada, cantidad = 1 }) {
  const items = leer()
  const existente = items.find((i) => i.publicacionId === publicacionId && i.tipoEntrada === tipoEntrada)
  if (existente) {
    existente.cantidad += cantidad
  } else {
    items.push({ publicacionId, tipoEntrada, cantidad })
  }
  guardar(items)
  return items
}

export function quitar(publicacionId, tipoEntrada) {
  const items = leer().filter((i) => !(i.publicacionId === publicacionId && i.tipoEntrada === tipoEntrada))
  guardar(items)
  return items
}

export function vaciar() {
  try {
    localStorage.removeItem(CLAVE)
  } catch {
    // Sin almacenamiento: nada que vaciar.
  }
}
