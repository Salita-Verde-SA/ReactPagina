/** Opciones de entrada del evento: las reales de `tiposEntrada`, o gratuitas si `cobraEntrada` es falso. */
export function opcionesDeEntrada(evento) {
  const tipos = Array.isArray(evento?.tiposEntrada) ? evento.tiposEntrada : []
  if (!evento?.cobraEntrada) {
    return (tipos.length ? tipos : [{ nombre: 'General' }]).map((t) => ({ nombre: t.nombre, precio: 0 }))
  }
  return tipos.map((t) => ({ nombre: t.nombre, precio: Number(t.precio) || 0 }))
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

function cantidadValida(valor) {
  return Number.isInteger(valor) && valor > 0 ? valor : 0
}

/** Total de la selección por tipo (`{[nombre]: cantidad}`): suma de precio × cantidad; ignora tipos que no existen. */
export function totalSeleccion(opciones, cantidades) {
  return (opciones ?? []).reduce((suma, o) => suma + o.precio * cantidadValida(cantidades?.[o.nombre]), 0)
}

/** Cantidad total de entradas elegidas, solo de los tipos que existen. */
export function cantidadSeleccion(opciones, cantidades) {
  return (opciones ?? []).reduce((suma, o) => suma + cantidadValida(cantidades?.[o.nombre]), 0)
}

/** Ítems del carrito local de la selección: uno por tipo con cantidad > 0, en el orden de las opciones. */
export function itemsSeleccion(publicacionId, opciones, cantidades) {
  return (opciones ?? [])
    .filter((o) => cantidadValida(cantidades?.[o.nombre]) > 0)
    .map((o) => ({ publicacionId, tipoEntrada: o.nombre, cantidad: cantidades[o.nombre] }))
}

/**
 * Qué muestra el CTA talón. Por precedencia: recién agregado (`agregado` = texto del valor, p. ej. "2 × General"),
 * evento pago sin tipos, sin selección y con selección (`cantidad` y `total` de la selección actual).
 */
export function estadoCta({ cantidad = 0, total = 0, gratis = false, sinEntradas = false, agregado = null }) {
  if (agregado) {
    return {
      resumen: 'Listo, están en tu carrito',
      valor: agregado,
      accion: 'Ver carrito',
      nombre: 'Listo, están en tu carrito. Ver carrito',
      deshabilitado: false,
      confirmado: true,
    }
  }
  if (sinEntradas) {
    return { resumen: 'Todavía no hay entradas', valor: '—', accion: 'Sin entradas', nombre: 'Sin entradas', deshabilitado: true, confirmado: false }
  }
  if (!(cantidad > 0)) {
    return {
      resumen: 'Elegí tus entradas',
      valor: gratis ? 'Gratis' : '$0',
      accion: 'Agregar',
      nombre: 'Elegí tus entradas',
      deshabilitado: false,
      vacio: true, // se puede tocar: lleva a los talones
      confirmado: false,
    }
  }
  const entradas = `${cantidad} ${cantidad === 1 ? 'entrada' : 'entradas'}`
  return {
    resumen: entradas,
    valor: gratis ? 'Gratis' : formatearPrecio(total),
    accion: 'Agregar',
    nombre: gratis ? `Agregar ${entradas} al carrito, gratis` : `Agregar ${entradas} al carrito por ${formatearPrecio(total)}`,
    deshabilitado: false,
    confirmado: false,
  }
}
