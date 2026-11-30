/**
 * Capas de texto y emoji (y marcos) del editor de fotos de la Fototeca. Modelo puro y dibujo sobre un contexto 2D.
 * Todo se expresa **relativo al marco de recorte** (posición en fracciones 0..1 del ancho/alto, tamaño como fracción
 * del ancho): la vista previa y la exportación a 1080×1350 dibujan con la misma función sobre una `salida` distinta y
 * coinciden proporcionalmente. Solo fuentes locales o genéricas (Figtree y Unbounded vienen con la app): nada de CDN.
 */

const acotar = (v, minimo, maximo) => Math.min(maximo, Math.max(minimo, v))
const ALTO_LINEA = 1.2
export const TAM_MINIMO = 0.02
export const TAM_MAXIMO = 0.6

export const FUENTES = [
  { id: 'figtree', etiqueta: 'Figtree', pila: '"Figtree", system-ui, sans-serif' },
  { id: 'unbounded', etiqueta: 'Unbounded', pila: '"Unbounded", "Figtree", system-ui, sans-serif' },
  { id: 'serif', etiqueta: 'Serif clásica', pila: 'Georgia, "Times New Roman", serif' },
  { id: 'mono', etiqueta: 'Máquina de escribir', pila: '"Courier New", ui-monospace, monospace' },
  { id: 'cursiva', etiqueta: 'Manuscrita', pila: '"Brush Script MT", "Segoe Script", cursive' },
  { id: 'titular', etiqueta: 'Titular', pila: 'Impact, "Arial Narrow", sans-serif' },
]

export const MARCOS = ['ninguno', 'fino', 'grueso', 'polaroid']

/** Capa nueva (texto por defecto, o `tipo: 'emoji'`). */
export function nuevaCapa(id, cambios = {}) {
  const emoji = cambios.tipo === 'emoji'
  return {
    id,
    tipo: 'texto',
    texto: emoji ? '⭐' : 'Tu texto',
    x: 0.5,
    y: 0.5,
    tam: emoji ? 0.2 : 0.08,
    rotacion: 0,
    fuente: 'figtree',
    peso: 700,
    color: '#ffffff',
    alineacion: 'centro',
    espaciado: 0,
    opacidad: 1,
    fondo: { activo: false, color: '#000000', opacidad: 0.55 },
    sombra: true,
    ...cambios,
  }
}

export const agregarCapa = (capas, capa) => [...capas, capa]
export const quitarCapa = (capas, id) => (capas.some((c) => c.id === id) ? capas.filter((c) => c.id !== id) : capas)

export function actualizarCapa(capas, id, cambios) {
  if (!capas.some((c) => c.id === id)) return capas
  return capas.map((c) => (c.id === id ? { ...c, ...cambios } : c))
}

/** Mueve el centro de la capa `dx`, `dy` (fracciones del marco), sin salir de 0..1. */
export function moverCapa(capas, id, dx, dy) {
  return capas.map((c) => (c.id === id ? { ...c, x: acotar(c.x + dx, 0, 1), y: acotar(c.y + dy, 0, 1) } : c))
}

export function escalarCapa(capas, id, factor) {
  return capas.map((c) => (c.id === id ? { ...c, tam: acotar(c.tam * factor, TAM_MINIMO, TAM_MAXIMO) } : c))
}

/** Suma `grados` al giro y lo normaliza a -180..180. */
export function rotarCapa(capas, id, grados) {
  return capas.map((c) => (c.id === id ? { ...c, rotacion: ((((c.rotacion + grados + 180) % 360) + 360) % 360) - 180 } : c))
}

/** Posición, tamaño y giro de la capa en píxeles de una `salida` (`{ ancho, alto }`). */
export function coordenadasExportacion(capa, salida) {
  return { x: capa.x * salida.ancho, y: capa.y * salida.alto, tam: capa.tam * salida.ancho, rotacion: (capa.rotacion * Math.PI) / 180 }
}

export function fuenteCss(capa, px) {
  const fuente = FUENTES.find((f) => f.id === capa.fuente) ?? FUENTES[0]
  return `${capa.peso} ${px}px ${fuente.pila}`
}

const lineasDe = (capa) => capa.texto.split('\n')
const espaciadoPx = (capa, tam) => (capa.espaciado / 100) * tam

/**
 * Caja de la capa en píxeles de la salida: centro (`x`, `y`), `ancho`, `alto` y `rotacion` (rad). `medir(texto, tamPx, capa)`
 * devuelve `{ ancho }` de una línea (en el navegador usa `ctx.measureText`).
 */
export function limitesCapa(capa, salida, medir) {
  const { x, y, tam, rotacion } = coordenadasExportacion(capa, salida)
  const lineas = lineasDe(capa)
  const extra = espaciadoPx(capa, tam)
  const ancho = Math.max(...lineas.map((l) => medir(l, tam, capa).ancho + extra * l.length))
  const alto = lineas.length * tam * ALTO_LINEA
  const relleno = capa.fondo?.activo ? { x: tam * 0.35, y: tam * 0.18 } : { x: 0, y: 0 }
  return { x, y, ancho: ancho + relleno.x * 2, alto: alto + relleno.y * 2, rotacion }
}

/** La capa de más arriba que contiene el punto (`fx`, `fy` en fracciones del marco), o `null`. */
export function capaEnPunto(capas, fx, fy, salida, medir) {
  for (let i = capas.length - 1; i >= 0; i -= 1) {
    const capa = capas[i]
    if (!capa.texto.trim()) continue
    const l = limitesCapa(capa, salida, medir)
    const dx = fx * salida.ancho - l.x
    const dy = fy * salida.alto - l.y
    const cos = Math.cos(l.rotacion)
    const sin = Math.sin(l.rotacion)
    const lx = dx * cos + dy * sin
    const ly = -dx * sin + dy * cos
    if (Math.abs(lx) <= l.ancho / 2 && Math.abs(ly) <= l.alto / 2) return capa
  }
  return null
}

const ANCLA = { izq: 'left', centro: 'center', der: 'right' }

/** Dibuja todas las capas con texto sobre `ctx` en una `salida` de `{ ancho, alto }` píxeles. */
export function dibujarCapas(ctx, capas, salida) {
  for (const capa of capas) {
    if (!capa.texto.trim()) continue
    const { x, y, tam, rotacion } = coordenadasExportacion(capa, salida)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rotacion)
    ctx.font = fuenteCss(capa, tam)
    ctx.textBaseline = 'middle'
    ctx.textAlign = ANCLA[capa.alineacion] ?? 'center'
    if (capa.espaciado) ctx.letterSpacing = `${Number(espaciadoPx(capa, tam).toFixed(2))}px`
    const lineas = lineasDe(capa)
    const anchoLinea = Math.max(...lineas.map((l) => ctx.measureText(l).width))
    const altoLinea = tam * ALTO_LINEA
    const anclaX = capa.alineacion === 'izq' ? -anchoLinea / 2 : capa.alineacion === 'der' ? anchoLinea / 2 : 0
    if (capa.fondo?.activo) {
      const px = tam * 0.35
      const py = tam * 0.18
      ctx.globalAlpha = capa.opacidad * capa.fondo.opacidad
      ctx.fillStyle = capa.fondo.color
      ctx.beginPath()
      const caja = [-anchoLinea / 2 - px, (-lineas.length * altoLinea) / 2 - py, anchoLinea + px * 2, lineas.length * altoLinea + py * 2]
      if (ctx.roundRect) ctx.roundRect(...caja, tam * 0.3)
      else ctx.rect(...caja)
      ctx.fill()
    }
    ctx.globalAlpha = capa.opacidad
    ctx.fillStyle = capa.color
    if (capa.sombra) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)'
      ctx.shadowBlur = tam * 0.12
      ctx.shadowOffsetY = tam * 0.04
    }
    lineas.forEach((linea, i) => ctx.fillText(linea, anclaX, (i - (lineas.length - 1) / 2) * altoLinea))
    ctx.restore()
  }
}

/** Dibuja el marco (`MARCOS`) sobre los bordes de una `salida`. */
export function dibujarMarco(ctx, marco, salida) {
  const { ancho: w, alto: h } = salida
  const bordes = {
    fino: [0.03 * w, 0.03 * w, 0.03 * w, 0.03 * w],
    grueso: [0.07 * w, 0.07 * w, 0.07 * w, 0.07 * w],
    polaroid: [0.05 * w, 0.2 * w, 0.05 * w, 0.05 * w],
  }[marco]
  if (!bordes) return
  const [arriba, abajo, izq, der] = bordes
  ctx.save()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, arriba)
  ctx.fillRect(0, h - abajo, w, abajo)
  ctx.fillRect(0, arriba, izq, h - arriba - abajo)
  ctx.fillRect(w - der, arriba, der, h - arriba - abajo)
  ctx.restore()
}
