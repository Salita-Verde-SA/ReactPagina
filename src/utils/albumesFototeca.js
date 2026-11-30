/** Helpers puros de los álbumes de la Fototeca (título, fecha corta, lugares libres, avisos de estado). */

/** Título que se muestra: el del álbum, si no el de su salida, si no "Álbum". */
export function tituloAlbum(album) {
  const propio = album?.titulo?.trim()
  return propio || album?.salida?.titulo || 'Álbum'
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** "20 nov" de `YYYY-MM-DD` (o con hora): se lee del texto, sin Date, para no depender del huso. */
export function fechaCorta(fecha) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha ?? '')
  if (!m) return ''
  const mes = MESES[Number(m[2]) - 1]
  return mes ? `${Number(m[3])} ${mes}` : ''
}

/** Fotos que todavía entran: el menor entre lo que queda en el álbum y en la Fototeca. */
export function lugaresLibres({ cantidadAlbum, cantidadTotal, maximoPorAlbum, maximo }) {
  return Math.max(0, Math.min(maximoPorAlbum - cantidadAlbum, maximo - cantidadTotal))
}

/** Estados del dueño que esconden el álbum a otras personas (copy en `fototecaTextos.album.avisos`). */
export const ESTADOS_AVISO = {
  OCULTO_POR_ASISTENCIA: 'ocultoPorAsistencia',
  SIN_ASISTENCIA: 'sinAsistencia',
}
