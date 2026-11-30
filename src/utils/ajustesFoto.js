/**
 * Ajustes "de pixel" del editor de fotos (funciones puras sobre `ImageData`-like `{ data, width, height }`): los que el
 * filtro CSS de `canvas` no cubre. Orden: tono (luces, sombras, temperatura, tinte, vibrancia, curva) -> nitidez ->
 * viñeta -> grano. Brillo (Exposición), contraste y saturación siguen en `filtroCss` (`ctx.filter`). El grano usa un
 * hash por pixel, no `Math.random`: la vista previa y la exportación son reproducibles y testeables.
 */

const acotar = (v, minimo, maximo) => Math.min(maximo, Math.max(minimo, v))
const byte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v)

/** Claves de pixel y su valor neutro; `hayAjustesPixel` y el editor las recorren. */
export const CLAVES_PIXEL = ['luces', 'sombras', 'temperatura', 'tinte', 'vibrancia', 'nitidez', 'vineta', 'grano', 'curvaSombras', 'curvaMedios', 'curvaLuces']

export function hayAjustesPixel(estado) {
  return CLAVES_PIXEL.some((clave) => Boolean(estado[clave]))
}

/**
 * Tabla de 256 valores de una curva tonal con tres puntos movibles en x = 0,25 / 0,5 / 0,75 (`sombras`, `medios`,
 * `luces`: desplazamiento vertical de -50 a +50 en puntos de 0..100). Pasa siempre por (0, 0) y (1, 1); interpola con
 * Catmull-Rom y se acota a 0..255.
 */
export function lutCurva({ sombras = 0, medios = 0, luces = 0 } = {}) {
  const puntos = [
    [0, 0],
    [0.25, 0.25 + acotar(sombras, -50, 50) / 100],
    [0.5, 0.5 + acotar(medios, -50, 50) / 100],
    [0.75, 0.75 + acotar(luces, -50, 50) / 100],
    [1, 1],
  ]
  const lut = new Uint8ClampedArray(256)
  for (let i = 0; i < 256; i += 1) {
    const x = i / 255
    let tramo = 0
    while (tramo < 3 && x > puntos[tramo + 1][0]) tramo += 1
    const p0 = puntos[Math.max(0, tramo - 1)]
    const p1 = puntos[tramo]
    const p2 = puntos[tramo + 1]
    const p3 = puntos[Math.min(4, tramo + 2)]
    const t = (x - p1[0]) / (p2[0] - p1[0])
    const t2 = t * t
    const t3 = t2 * t
    const y = 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3)
    lut[i] = Math.round(acotar(y, 0, 1) * 255)
  }
  lut[0] = 0
  lut[255] = 255
  return lut
}

/** Ruido determinista en 0..1 a partir del índice del pixel. */
function ruido(i) {
  let h = (i + 1) * 374761393
  h = (h ^ (h >>> 13)) * 1274126177
  h ^= h >>> 16
  return (h >>> 0) / 4294967295
}

const suave = (a, b, x) => {
  const t = acotar((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

function nitidez(imagen, cantidad) {
  const { data, width: w, height: h } = imagen
  const fuente = new Uint8ClampedArray(data)
  const k = (acotar(cantidad, 0, 100) / 100) * 1.5
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      for (let c = 0; c < 3; c += 1) {
        let suma = 0
        let n = 0
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const xx = x + dx
            const yy = y + dy
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue
            suma += fuente[(yy * w + xx) * 4 + c]
            n += 1
          }
        }
        const v = fuente[i + c]
        data[i + c] = byte(Math.round(v + k * (v - suma / n)))
      }
    }
  }
}

/**
 * Aplica sobre `imagen` (se modifica y se devuelve) los ajustes de pixel del `estado`. `region` (`{ x, y, ancho, alto }`,
 * por defecto toda la imagen) fija el centro y el tamaño de la viñeta: en la vista previa es el marco de recorte.
 */
export function procesarPixeles(imagen, estado, { region } = {}) {
  if (!hayAjustesPixel(estado)) return imagen
  const { data, width: w, height: h } = imagen
  const luces = acotar(estado.luces ?? 0, -100, 100) / 100
  const sombras = acotar(estado.sombras ?? 0, -100, 100) / 100
  const temperatura = acotar(estado.temperatura ?? 0, -100, 100) / 100
  const tinte = acotar(estado.tinte ?? 0, -100, 100) / 100
  const vibrancia = acotar(estado.vibrancia ?? 0, -100, 100) / 100
  const grano = acotar(estado.grano ?? 0, 0, 100) / 100
  const vineta = acotar(estado.vineta ?? 0, 0, 100) / 100
  const conCurva = Boolean(estado.curvaSombras || estado.curvaMedios || estado.curvaLuces)
  const lut = conCurva ? lutCurva({ sombras: estado.curvaSombras, medios: estado.curvaMedios, luces: estado.curvaLuces }) : null
  const tono = luces || sombras || temperatura || tinte || vibrancia || lut

  if (tono) {
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i]
      let g = data[i + 1]
      let b = data[i + 2]
      const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
      if (sombras || luces) {
        const delta = (sombras * 0.35 * (1 - l) * (1 - l) + luces * 0.35 * l * l) * 255
        r += delta
        g += delta
        b += delta
      }
      if (temperatura || tinte) {
        r += temperatura * 30 + tinte * 8
        b += -temperatura * 30 + tinte * 8
        g -= tinte * 25
      }
      if (vibrancia) {
        const maximo = Math.max(r, g, b)
        const saturacion = maximo > 0 ? (maximo - Math.min(r, g, b)) / maximo : 0
        const factor = vibrancia > 0 ? 1 + vibrancia * (1 - saturacion) : 1 + vibrancia * 0.7
        const gris = 0.2126 * r + 0.7152 * g + 0.0722 * b
        r = gris + (r - gris) * factor
        g = gris + (g - gris) * factor
        b = gris + (b - gris) * factor
      }
      r = byte(Math.round(r))
      g = byte(Math.round(g))
      b = byte(Math.round(b))
      if (lut) {
        r = lut[r]
        g = lut[g]
        b = lut[b]
      }
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
    }
  }

  if (estado.nitidez) nitidez(imagen, estado.nitidez)

  if (vineta || grano) {
    const caja = region ?? { x: 0, y: 0, ancho: w, alto: h }
    const cx = caja.x + caja.ancho / 2
    const cy = caja.y + caja.alto / 2
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4
        let factor = 1
        if (vineta) {
          const d = Math.hypot((x - cx) / (caja.ancho / 2), (y - cy) / (caja.alto / 2)) / Math.SQRT2
          factor = 1 - vineta * 0.9 * suave(0.35, 1, d)
        }
        const ruidoPixel = grano ? (ruido(y * w + x) - 0.5) * grano * 70 : 0
        data[i] = byte(Math.round(data[i] * factor + ruidoPixel))
        data[i + 1] = byte(Math.round(data[i + 1] * factor + ruidoPixel))
        data[i + 2] = byte(Math.round(data[i + 2] * factor + ruidoPixel))
      }
    }
  }
  return imagen
}

/** Color promedio (0..255 por canal) de una imagen; para el resplandor ambiente del editor. */
export function colorPromedio({ data }) {
  let r = 0
  let g = 0
  let b = 0
  const n = data.length / 4
  for (let i = 0; i < data.length; i += 4) {
    r += data[i]
    g += data[i + 1]
    b += data[i + 2]
  }
  return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) }
}
