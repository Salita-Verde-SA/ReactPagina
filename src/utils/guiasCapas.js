/**
 * Imanes y guías al mover, girar y escalar las capas del editor de fotos (funciones puras). Posiciones y cajas en
 * fracciones del marco de recorte; el umbral va en píxeles del marco que se ve, así se siente igual con cualquier zoom o
 * tamaño de pantalla. Las guías son solo de la vista previa: nunca se exportan.
 */

const aGrados = (rad) => (rad * 180) / Math.PI

/** Caja alineada a los ejes que envuelve a un rectángulo `ancho` x `alto` girado `grados`. */
export function cajaAlineada(ancho, alto, grados) {
  const t = (grados * Math.PI) / 180
  const c = Math.abs(Math.cos(t))
  const s = Math.abs(Math.sin(t))
  return { ancho: ancho * c + alto * s, alto: ancho * s + alto * c }
}

/** Quita el ruido de coma flotante de las posiciones (1e-9). */
const redondear = (v) => Math.round(v * 1e9) / 1e9

/** Mejor candidato (el más cercano dentro del umbral) para un eje, o `null`. */
function mejor(valor, candidatos, umbral) {
  let elegido = null
  let distancia = Infinity
  for (const c of candidatos) {
    const d = Math.abs(valor - c.valor)
    // En un empate gana el que vino primero (centro, márgenes, después las otras capas).
    if (d <= umbral && d < distancia - 1e-9) {
      distancia = d
      elegido = c
    }
  }
  return elegido
}

/**
 * Pega el centro (`x`, `y`) de una capa, de caja `ancho` x `alto` (ya alineada, ver `cajaAlineada`), a: el centro del
 * marco, los márgenes seguros (`margen`, 5 %) y los centros y bordes de `otras` (`{ x, y, ancho, alto }`). `marco` es el
 * tamaño en píxeles del marco en pantalla y `umbral` los píxeles de atracción. Devuelve `{ x, y, guias }`; cada guía es
 * `{ eje: 'x' | 'y', pos, tipo: 'centro' | 'margen' | 'capa' }` (`eje: 'x'` = línea vertical en `pos`). `desactivado`
 * (Alt) devuelve la posición sin tocar.
 */
export function ajustarPosicion({ x, y, ancho, alto }, { marco, umbral = 6, margen = 0.05, otras = [], desactivado = false }) {
  if (desactivado) return { x, y, guias: [] }
  const ejes = [
    { clave: 'x', valor: x, medio: ancho / 2, px: marco.ancho, otrasPos: (o) => [o.x, o.ancho / 2] },
    { clave: 'y', valor: y, medio: alto / 2, px: marco.alto, otrasPos: (o) => [o.y, o.alto / 2] },
  ]
  const resultado = { x, y, guias: [] }
  for (const eje of ejes) {
    const candidatos = [
      { valor: 0.5, guia: 0.5, tipo: 'centro' },
      { valor: margen + eje.medio, guia: margen, tipo: 'margen' },
      { valor: 1 - margen - eje.medio, guia: 1 - margen, tipo: 'margen' },
    ]
    for (const otra of otras) {
      const [centro, medio] = eje.otrasPos(otra)
      candidatos.push({ valor: centro, guia: centro, tipo: 'capa' })
      candidatos.push({ valor: centro - medio + eje.medio, guia: centro - medio, tipo: 'capa' })
      candidatos.push({ valor: centro + medio - eje.medio, guia: centro + medio, tipo: 'capa' })
    }
    const elegido = mejor(eje.valor, candidatos, umbral / eje.px)
    if (elegido) {
      resultado[eje.clave] = redondear(elegido.valor)
      resultado.guias.push({ eje: eje.clave, pos: redondear(elegido.guia), tipo: elegido.tipo })
    }
  }
  return resultado
}

/** Normaliza a -180..180. */
const normalizar = (g) => ((((g + 180) % 360) + 360) % 360) - 180

/**
 * Pega el giro a múltiplos de 45° (0, 45, 90, 135, 180...) dentro de `umbral` grados. Devuelve `{ angulo, ajustado }` con
 * el ángulo normalizado a -180..180.
 */
export function ajustarAngulo(grados, { umbral = 4, desactivado = false } = {}) {
  if (desactivado) return { angulo: grados, ajustado: false }
  const normal = normalizar(grados)
  const cercano = Math.round(normal / 45) * 45
  if (Math.abs(normal - cercano) <= umbral) {
    const angulo = cercano === 180 && normal < 0 ? -180 : cercano
    return { angulo: Object.is(angulo, -0) ? 0 : angulo, ajustado: true }
  }
  return { angulo: Math.abs(grados) > 180 ? normal : grados, ajustado: false }
}

/** Pega el tamaño a `base` (el 100 %) dentro de ±`umbral` (3 % del tamaño). */
export function ajustarEscala(tam, base, { umbral = 0.03, desactivado = false } = {}) {
  if (desactivado) return { tam, ajustado: false }
  return Math.abs(tam - base) <= base * umbral ? { tam: base, ajustado: true } : { tam, ajustado: false }
}

export { aGrados }
