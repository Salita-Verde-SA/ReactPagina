const normalizar = (texto) => String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']

/** Fila de horarios que corresponde al día de `ahora` (zona del navegador), o `null` si hoy no abre. */
export function horarioDeHoy(horarios, ahora = new Date()) {
  if (!Array.isArray(horarios)) return null
  const hoy = DIAS[ahora.getDay()]
  return horarios.find((h) => normalizar(h?.dia) === hoy) ?? null
}

/** "23:00 – 06:00" (o "desde las 10:00" / "" si faltan datos). */
export function textoHorario(horario) {
  if (!horario) return ''
  const { apertura, cierre } = horario
  if (apertura && cierre) return `${apertura} – ${cierre}`
  if (apertura) return `desde las ${apertura}`
  if (cierre) return `hasta las ${cierre}`
  return ''
}
