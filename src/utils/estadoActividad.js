const UNIDADES = {
  D: ['día', 'días'],
  W: ['semana', 'semanas'],
  M: ['mes', 'meses'],
  Y: ['año', 'años'],
}

/**
 * Texto accesible del estado de actividad que calcula el servidor (`{ enLinea, inactivoDesde }`): "En línea" o
 * "Activo hace 2 semanas". Devuelve `null` si no hay nada que mostrar. Solo formatea: el cálculo es del backend.
 */
export function textoEstadoActividad(estado) {
  if (!estado) return null
  if (estado.enLinea) return 'En línea'
  const m = /^(\d+)([DWMY])$/.exec(estado.inactivoDesde ?? '')
  if (!m) return null
  const cantidad = Number(m[1])
  const [singular, plural] = UNIDADES[m[2]]
  return `Activo hace ${cantidad} ${cantidad === 1 ? singular : plural}`
}
