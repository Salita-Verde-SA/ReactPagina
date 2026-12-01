/**
 * Geometria y ajustes del editor de fotos de la Fototeca (funciones puras, sin DOM). Todas las fotos salen 4:5 a
 * 1080x1350 px: el marco de recorte esta bloqueado en 4:5 y solo se mueve y se acerca.
 *
 * Estado: `{ giro (0|90|180|270, horario), espejo, zoom (1..ZOOM_MAXIMO), cx, cy (centro del marco como fraccion 0..1
 * de la imagen ya girada), brillo, contraste, saturacion (-50..+50), filtro (id de FILTROS) }`.
 * El espejo se aplica despues del giro, sobre lo que se ve.
 */

export const ASPECTO = 4 / 5
export const SALIDA = { ancho: 1080, alto: 1350 }
export const ZOOM_MAXIMO = 4
export const ANGULO_MAXIMO = 15
export const AJUSTE_MAXIMO = 50

/** Presets: `css` se antepone a los ajustes manuales. "original" no cambia nada. */
export const FILTROS = [
  { id: 'original', css: '' },
  { id: 'noche', css: 'brightness(0.82) contrast(1.18) saturate(0.85) hue-rotate(-12deg)' },
  { id: 'calido', css: 'sepia(0.35) saturate(1.2) brightness(1.04)' },
  { id: 'bn', css: 'grayscale(1) contrast(1.1)' },
  { id: 'neon', css: 'saturate(1.9) contrast(1.15) hue-rotate(-8deg)' },
  { id: 'frio', css: 'saturate(1.1) hue-rotate(12deg) brightness(1.02)' },
  { id: 'mate', css: 'contrast(0.88) brightness(1.06) saturate(0.8)' },
  { id: 'vivido', css: 'saturate(1.5) contrast(1.1)' },
  { id: 'cine', css: 'contrast(1.15) saturate(0.9) sepia(0.15) hue-rotate(-10deg)' },
  { id: 'vintage', css: 'sepia(0.5) contrast(0.92) brightness(1.05) saturate(0.9)' },
  { id: 'dramatico', css: 'contrast(1.35) saturate(0.8) brightness(0.92)' },
]

export const estadoInicial = () => ({
  giro: 0,
  espejo: false,
  zoom: 1,
  cx: 0.5,
  cy: 0.5,
  brillo: 0,
  contraste: 0,
  saturacion: 0,
  filtro: 'original',
  angulo: 0,
  luces: 0,
  sombras: 0,
  temperatura: 0,
  tinte: 0,
  vibrancia: 0,
  nitidez: 0,
  vineta: 0,
  grano: 0,
  curvaSombras: 0,
  curvaMedios: 0,
  curvaLuces: 0,
  capas: [],
  marco: 'ninguno',
})

const acotar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor))

/** Lados de la imagen despues de girarla. */
export function dimensionesGiradas(ancho, alto, giro) {
  return giro === 90 || giro === 270 ? { ancho: alto, alto: ancho } : { ancho, alto }
}

const aRadianes = (grados) => (acotar(grados, -ANGULO_MAXIMO, ANGULO_MAXIMO) * Math.PI) / 180

/**
 * Centro (en pixeles) del marco `w`x`h` acotado para que sus cuatro esquinas, vistas en la imagen sin enderezar,
 * queden dentro de ella. Sin angulo es un simple acotado; con angulo se proyecta de a una restriccion por vez
 * (el conjunto permitido es convexo, converge).
 */
function acotarCentro(ancho, alto, w, h, cx, cy, angulo) {
  if (!angulo) {
    return { x: acotar(cx * ancho, w / 2, ancho - w / 2), y: acotar(cy * alto, h / 2, alto - h / 2) }
  }
  const c = Math.cos(angulo)
  const s = Math.sin(angulo)
  let dx = cx * ancho - ancho / 2
  let dy = cy * alto - alto / 2
  for (let vuelta = 0; vuelta < 40; vuelta += 1) {
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const u = dx + (sx * w) / 2
        const v = dy + (sy * h) / 2
        let px = u * c + v * s
        if (Math.abs(px) > ancho / 2) {
          const exceso = px - Math.sign(px) * (ancho / 2)
          dx -= exceso * c
          dy -= exceso * s
        }
        const u2 = dx + (sx * w) / 2
        const v2 = dy + (sy * h) / 2
        px = -u2 * s + v2 * c
        if (Math.abs(px) > alto / 2) {
          const exceso = px - Math.sign(px) * (alto / 2)
          dx -= exceso * -s
          dy -= exceso * c
        }
      }
    }
  }
  return { x: dx + ancho / 2, y: dy + alto / 2 }
}

/**
 * Marco 4:5 dentro de una imagen de `ancho` x `alto`: el mayor posible (si hay `angulo`, el mayor que cabe dentro de
 * la imagen enderezada) dividido por `zoom`, centrado en (`cx`, `cy`) pero siempre dentro de la imagen.
 * Devuelve `{ x, y, ancho, alto }` en pixeles.
 */
export function recorteParaAspecto(ancho, alto, { zoom = 1, cx = 0.5, cy = 0.5, angulo = 0 } = {}, aspecto = ASPECTO) {
  const z = acotar(zoom, 1, ZOOM_MAXIMO)
  const t = Math.abs(aRadianes(angulo))
  const c = Math.cos(t)
  const s = Math.sin(t)
  const altoBase = Math.min(ancho / (aspecto * c + s), alto / (aspecto * s + c))
  const h = altoBase / z
  const w = h * aspecto
  const centro = acotarCentro(ancho, alto, w, h, cx, cy, aRadianes(angulo))
  return { x: centro.x - w / 2, y: centro.y - h / 2, ancho: w, alto: h }
}

/** Marco de recorte (en pixeles de la imagen girada) para el estado dado; `aspecto` es ancho/alto (defecto 4:5). */
export function rectRecorte(ancho, alto, estado, aspecto = ASPECTO) {
  const g = dimensionesGiradas(ancho, alto, estado.giro)
  return recorteParaAspecto(g.ancho, g.alto, estado, aspecto)
}

/** Devuelve el estado con zoom y centro acotados para que el marco quede dentro de la imagen. */
export function normalizarRecorte(ancho, alto, estado, aspecto = ASPECTO) {
  const g = dimensionesGiradas(ancho, alto, estado.giro)
  const r = recorteParaAspecto(g.ancho, g.alto, estado, aspecto)
  return { ...estado, zoom: acotar(estado.zoom, 1, ZOOM_MAXIMO), cx: (r.x + r.ancho / 2) / g.ancho, cy: (r.y + r.alto / 2) / g.alto }
}

/** Mueve el marco `dx`, `dy` (fracciones del ancho y alto de la imagen girada) y lo mantiene dentro. */
export function mover(ancho, alto, estado, dx, dy, aspecto = ASPECTO) {
  return normalizarRecorte(ancho, alto, { ...estado, cx: estado.cx + dx, cy: estado.cy + dy }, aspecto)
}

/** Gira 90 grados (`sentido` 1 = horario, -1 = antihorario). El marco vuelve al centro con zoom 1. */
export function girar(estado, sentido) {
  return { ...estado, giro: (((estado.giro + 90 * sentido) % 360) + 360) % 360, zoom: 1, cx: 0.5, cy: 0.5 }
}

export const espejar = (estado) => ({ ...estado, espejo: !estado.espejo })

/** Hay algo que restablecer (cualquier diferencia con `estadoInicial`; la lista de capas cuenta por contenido). */
export function hayCambios(estado) {
  const base = estadoInicial()
  return Object.keys(base).some((clave) => (Array.isArray(base[clave]) ? (estado[clave]?.length ?? 0) > 0 : estado[clave] !== base[clave]))
}

const multiplicar = (A, B) => {
  // A . B: se aplica primero B y despues A. Matriz [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f.
  const [a1, b1, c1, d1, e1, f1] = A
  const [a2, b2, c2, d2, e2, f2] = B
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ]
}

/** Giro y espejo: lleva la imagen original a la imagen "girada" (sin enderezar, recortar ni escalar). */
function matrizOrientacion(ancho, alto, estado) {
  const g = dimensionesGiradas(ancho, alto, estado.giro)
  const giro = {
    0: [1, 0, 0, 1, 0, 0],
    90: [0, 1, -1, 0, alto, 0],
    180: [-1, 0, 0, -1, ancho, alto],
    270: [0, -1, 1, 0, 0, ancho],
  }[estado.giro]
  const espejo = estado.espejo ? [-1, 0, 0, 1, g.ancho, 0] : [1, 0, 0, 1, 0, 0]
  return multiplicar(espejo, giro)
}

/** Giro y espejo y, ademas, el enderezado (rotacion de `angulo` grados alrededor del centro de la imagen girada). */
function matrizEnderezada(ancho, alto, estado) {
  const g = dimensionesGiradas(ancho, alto, estado.giro)
  const t = aRadianes(estado.angulo ?? 0)
  const c = Math.cos(t)
  const s = Math.sin(t)
  const cx = g.ancho / 2
  const cy = g.alto / 2
  const enderezar = [c, s, -s, c, cx - (c * cx - s * cy), cy - (s * cx + c * cy)]
  return multiplicar(enderezar, matrizOrientacion(ancho, alto, estado))
}

/**
 * Matriz 2D (para `ctx.setTransform(...matriz)`) que lleva los pixeles de la imagen original al lienzo de salida:
 * giro -> espejo -> enderezado -> recorte -> escala a `salida`. Se dibuja con `drawImage(imagen, 0, 0)`.
 */
export function matrizExportacion(ancho, alto, estado, salida = SALIDA) {
  const g = dimensionesGiradas(ancho, alto, estado.giro)
  // El marco tiene la proporcion de la salida (4:5 para la Fototeca y los eventos, 1:1 para un logo, 16:10 para portadas)
  const r = recorteParaAspecto(g.ancho, g.alto, estado, salida.ancho / salida.alto)
  const k = salida.ancho / r.ancho
  return multiplicar([k, 0, 0, k, -r.x * k, -r.y * k], matrizEnderezada(ancho, alto, estado))
}

/** Igual pero para la vista previa del editor: la imagen girada y espejada completa, a `escala`, sin recorte. */
export function matrizVista(ancho, alto, estado, escala) {
  return multiplicar([escala, 0, 0, escala, 0, 0], matrizEnderezada(ancho, alto, estado))
}

/** Valor del filtro CSS/canvas (`ctx.filter`) del preset mas los ajustes. "none" si no hay nada que aplicar. */
export function filtroCss(estado) {
  const partes = []
  const preset = FILTROS.find((f) => f.id === estado.filtro)
  if (preset?.css) partes.push(preset.css)
  const factor = (v) => Number((1 + acotar(v, -AJUSTE_MAXIMO, AJUSTE_MAXIMO) / 100).toFixed(2))
  if (estado.brillo) partes.push(`brightness(${factor(estado.brillo)})`)
  if (estado.contraste) partes.push(`contrast(${factor(estado.contraste)})`)
  if (estado.saturacion) partes.push(`saturate(${factor(estado.saturacion)})`)
  return partes.length ? partes.join(' ') : 'none'
}
