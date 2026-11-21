/** Rangos de fecha rápidos para los filtros ("Hoy", "Este finde"), calculados en hora de Argentina. */

const ZONA = 'America/Argentina/Buenos_Aires'
const DIAS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function partes(ahora) {
  const formato = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  })
  const p = Object.fromEntries(formato.formatToParts(ahora).map((x) => [x.type, x.value]))
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), dow: DIAS.indexOf(p.weekday) }
}

// Date.UTC normaliza los desbordes de día/mes/año.
const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10)

export function rangoHoy(ahora = new Date()) {
  const { y, m, d } = partes(ahora)
  const hoy = iso(y, m, d)
  return { desde: hoy, hasta: hoy }
}

/**
 * Viernes a domingo. Lunes a jueves: el que viene; viernes: el de hoy (antes o después de las 18);
 * sábado y domingo: el que está en curso.
 */
export function rangoFinde(ahora = new Date()) {
  const { y, m, d, dow } = partes(ahora)
  let hastaViernes
  if (dow === 5) hastaViernes = 0
  else if (dow === 6) hastaViernes = -1
  else if (dow === 0) hastaViernes = -2
  else hastaViernes = 5 - dow
  return { desde: iso(y, m, d + hastaViernes), hasta: iso(y, m, d + hastaViernes + 2) }
}

/** `'hoy' | 'finde' | null` según el rango `desde`/`hasta` de los filtros. */
export function nombreRangoActivo({ desde, hasta } = {}, ahora = new Date()) {
  if (!desde || !hasta) return null
  const igual = (r) => r.desde === desde && r.hasta === hasta
  if (igual(rangoHoy(ahora))) return 'hoy'
  if (igual(rangoFinde(ahora))) return 'finde'
  return null
}

/** Cantidad de filtros activos: tipo, género, rango de fechas (cuenta como uno), precio y localidad. */
export function contarFiltrosActivos(filtros = {}) {
  return [filtros.tipoLugar, filtros.genero, filtros.desde || filtros.hasta, filtros.precioMax, filtros.localidad].filter(Boolean).length
}
