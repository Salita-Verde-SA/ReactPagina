const MIN = 60 * 1000
const HORA = 60 * MIN
const DIA = 24 * HORA

/** "ahora", "hace 5 min", "hace 2 h", "hace 3 d" y, pasada una semana, "12 nov". Función pura (el reloj es un parámetro). */
export function tiempoRelativo(fecha, ahora = new Date()) {
  const momento = fecha ? new Date(fecha) : null
  if (!momento || Number.isNaN(momento.getTime())) return ''
  const diferencia = ahora.getTime() - momento.getTime()
  if (diferencia < MIN) return 'ahora'
  if (diferencia < HORA) return `hace ${Math.floor(diferencia / MIN)} min`
  if (diferencia < DIA) return `hace ${Math.floor(diferencia / HORA)} h`
  if (diferencia < 7 * DIA) return `hace ${Math.floor(diferencia / DIA)} d`
  return momento.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }).replace('.', '')
}
