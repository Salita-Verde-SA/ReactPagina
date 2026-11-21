/**
 * Utilidades puras del calendario de rangos: matriz de mes (lunes primero), máquina de estados del rango,
 * reglas de días deshabilitados y movimiento del foco con teclado. Las fechas son strings ISO `YYYY-MM-DD` y toda
 * la aritmética es en UTC (sin zona horaria del dispositivo).
 */

const MS_DIA = 86400000
const parsear = (iso) => {
  const [a, m, d] = iso.split('-').map(Number)
  return Date.UTC(a, m - 1, d)
}
const aIso = (ms) => new Date(ms).toISOString().slice(0, 10)

export function anadirDias(iso, dias) {
  return aIso(parsear(iso) + dias * MS_DIA)
}

/** Suma meses conservando el día; si el mes destino es más corto, usa su último día. */
export function anadirMeses(iso, meses) {
  const [a, m, d] = iso.split('-').map(Number)
  const total = a * 12 + (m - 1) + meses
  const anio = Math.floor(total / 12)
  const mes = total % 12
  const ultimo = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate()
  return aIso(Date.UTC(anio, mes, Math.min(d, ultimo)))
}

/** Día de la semana con lunes = 0 … domingo = 6. */
const diaSemana = (iso) => (new Date(parsear(iso)).getUTCDay() + 6) % 7

/** Semanas (filas de 7 días, lunes primero) que cubren el mes `mes` (0-11): `{ iso, dia, fueraDelMes }`. */
export function matrizMes(anio, mes) {
  const primero = aIso(Date.UTC(anio, mes, 1))
  const ultimo = aIso(Date.UTC(anio, mes + 1, 0))
  const inicio = anadirDias(primero, -diaSemana(primero))
  const fin = anadirDias(ultimo, 6 - diaSemana(ultimo))
  const semanas = []
  for (let cursor = inicio; cursor <= fin; cursor = anadirDias(cursor, 7)) {
    semanas.push(
      Array.from({ length: 7 }, (_, i) => {
        const iso = anadirDias(cursor, i)
        const [a, m, d] = iso.split('-').map(Number)
        return { iso, dia: d, fueraDelMes: a !== anio || m - 1 !== mes }
      })
    )
  }
  return semanas
}

const formato = (opciones) => new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', ...opciones })

/** "sábado 5 de diciembre" (nombre accesible de un día). */
export function etiquetaDia(iso) {
  return formato({ weekday: 'long', day: 'numeric', month: 'long' })
    .format(parsear(iso))
    .replace(',', '')
}

/** "diciembre de 2026" (`mes` 0-11). */
export function etiquetaMes(anio, mes) {
  return formato({ month: 'long', year: 'numeric' }).format(Date.UTC(anio, mes, 1))
}

/**
 * Máquina de estados del rango. Sin inicio (o solo con fin): el clic fija el inicio. Con inicio sin fin: el clic fija
 * el fin (el mismo día es un rango de un día; un día anterior intercambia: pasa a ser el inicio y el inicio viejo
 * el fin). Con rango completo: reinicia con el clic como inicio.
 */
export function seleccionarDia({ desde, hasta } = {}, iso) {
  if (!desde || hasta) return { desde: iso, hasta: undefined }
  if (iso < desde) return { desde: iso, hasta: desde }
  return { desde, hasta: iso }
}

/** Posición del día en el rango: `'unico' | 'inicio' | 'fin' | 'medio' | null`. */
export function enRango(iso, { desde, hasta } = {}) {
  if (!desde) return null
  if (!hasta || hasta === desde) return iso === desde ? 'unico' : null
  if (iso === desde) return 'inicio'
  if (iso === hasta) return 'fin'
  return iso > desde && iso < hasta ? 'medio' : null
}

export function esDeshabilitado(iso, { min, max } = {}) {
  return (min !== undefined && iso < min) || (max !== undefined && iso > max)
}

const acotar = (iso, { min, max } = {}) => {
  if (min !== undefined && iso < min) return min
  if (max !== undefined && iso > max) return max
  return iso
}

/** Día al que pasa el foco con la tecla (acotado a los días habilitados) o `null` si la tecla no mueve. */
export function moverFoco(iso, tecla, limites = {}) {
  let destino
  switch (tecla) {
    case 'ArrowLeft': destino = anadirDias(iso, -1); break
    case 'ArrowRight': destino = anadirDias(iso, 1); break
    case 'ArrowUp': destino = anadirDias(iso, -7); break
    case 'ArrowDown': destino = anadirDias(iso, 7); break
    case 'Home': destino = anadirDias(iso, -diaSemana(iso)); break
    case 'End': destino = anadirDias(iso, 6 - diaSemana(iso)); break
    case 'PageUp': destino = anadirMeses(iso, -1); break
    case 'PageDown': destino = anadirMeses(iso, 1); break
    default: return null
  }
  return acotar(destino, limites)
}
