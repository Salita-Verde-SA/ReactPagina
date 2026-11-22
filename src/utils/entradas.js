/** Opciones de entrada del evento: las reales de `tiposEntrada`, o gratuitas si `cobraEntrada` es falso. */
export function opcionesDeEntrada(evento) {
  const tipos = Array.isArray(evento?.tiposEntrada) ? evento.tiposEntrada : []
  if (!evento?.cobraEntrada) {
    return (tipos.length ? tipos : [{ nombre: 'General' }]).map((t) => ({ nombre: t.nombre, precio: 0 }))
  }
  return tipos.map((t) => ({ nombre: t.nombre, precio: Number(t.precio) || 0 }))
}

/** Total de la selección: precio de la entrada elegida por la cantidad (0 si no hay selección válida). */
export function totalEntradas(opciones, nombreElegido, cantidad) {
  const elegida = (opciones ?? []).find((o) => o.nombre === nombreElegido)
  if (!elegida || !(cantidad > 0)) return 0
  return elegida.precio * cantidad
}

/** Precio mínimo del evento: 0 si es gratis, `null` si es pago pero no tiene tipos de entrada. */
export function precioDesde(evento) {
  const opciones = opcionesDeEntrada(evento)
  if (opciones.length === 0) return null
  return Math.min(...opciones.map((o) => o.precio))
}

/** "$6.000" (sin decimales ni espacio, como en los botones y datos clave). */
export function formatearPrecio(valor) {
  return `$${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(valor)}`
}
