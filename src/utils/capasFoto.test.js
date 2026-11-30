import { describe, expect, it, vi } from 'vitest'
import {
  FUENTES,
  actualizarCapa,
  agregarCapa,
  capaEnPunto,
  coordenadasExportacion,
  dibujarCapas,
  dibujarMarco,
  escalarCapa,
  fuenteCss,
  limitesCapa,
  moverCapa,
  nuevaCapa,
  quitarCapa,
  rotarCapa,
} from './capasFoto'
import { registrarPaquete } from './stickersFoto'

const medir = (texto, tamPx) => ({ ancho: texto.length * tamPx * 0.5 })
const SALIDA = { ancho: 1080, alto: 1350 }

describe('nuevaCapa', () => {
  it('crea un texto centrado con valores por defecto utiles', () => {
    const c = nuevaCapa('t1')
    expect(c).toMatchObject({ id: 't1', tipo: 'texto', x: 0.5, y: 0.5, rotacion: 0, opacidad: 1, alineacion: 'centro' })
    expect(c.tam).toBeGreaterThan(0.03)
    expect(c.tam).toBeLessThan(0.2)
    expect(c.fondo).toMatchObject({ activo: false })
    expect(c.sombra).toBe(true)
  })

  it('un sticker es una capa del mismo modelo (paquete + id), mas grande que un texto', () => {
    const e = nuevaCapa('e1', { tipo: 'sticker', paquete: 'emojis', stickerId: '🔥' })
    expect(e).toMatchObject({ tipo: 'sticker', paquete: 'emojis', stickerId: '🔥' })
    expect(e.tam).toBeGreaterThan(nuevaCapa('t').tam)
    // por defecto un sticker es un emoji del paquete basico
    expect(nuevaCapa('e2', { tipo: 'sticker' })).toMatchObject({ paquete: 'emojis', stickerId: '⭐' })
  })

  it('las fuentes son solo locales o genericas, sin CDN', () => {
    expect(FUENTES.map((f) => f.id)).toEqual(expect.arrayContaining(['figtree', 'unbounded', 'serif', 'mono', 'cursiva']))
    for (const f of FUENTES) {
      expect(f.pila).not.toMatch(/http|cdn|googleapis/i)
      expect(f.etiqueta.length).toBeGreaterThan(2)
    }
  })
})

describe('lista de capas (inmutable)', () => {
  const a = nuevaCapa('a', { texto: 'A' })
  const b = nuevaCapa('b', { texto: 'B' })

  it('agrega al final, actualiza y quita por id sin mutar', () => {
    const lista = Object.freeze([a])
    const conB = agregarCapa(lista, b)
    expect(conB.map((c) => c.id)).toEqual(['a', 'b'])
    expect(lista).toHaveLength(1)
    const cambiada = actualizarCapa(conB, 'b', { texto: 'Hola', color: '#ff0000' })
    expect(cambiada[1]).toMatchObject({ texto: 'Hola', color: '#ff0000' })
    expect(conB[1].texto).toBe('B')
    expect(quitarCapa(cambiada, 'a').map((c) => c.id)).toEqual(['b'])
    expect(quitarCapa(cambiada, 'zzz')).toHaveLength(2)
  })

  it('actualizar un id inexistente no cambia nada', () => {
    const lista = [a]
    expect(actualizarCapa(lista, 'nope', { texto: 'x' })).toBe(lista)
  })
})

describe('mover, escalar y rotar', () => {
  const capa = nuevaCapa('a', { x: 0.5, y: 0.5, tam: 0.1 })

  it('mover suma fracciones del marco y se queda dentro de 0..1', () => {
    const m = moverCapa([capa], 'a', 0.1, -0.2)[0]
    expect(m.x).toBeCloseTo(0.6, 6)
    expect(m.y).toBeCloseTo(0.3, 6)
    const fuera = moverCapa([capa], 'a', 5, -5)[0]
    expect(fuera.x).toBe(1)
    expect(fuera.y).toBe(0)
  })

  it('escalar multiplica el tamaño y lo acota', () => {
    expect(escalarCapa([capa], 'a', 2)[0].tam).toBeCloseTo(0.2, 6)
    expect(escalarCapa([capa], 'a', 0.5)[0].tam).toBeCloseTo(0.05, 6)
    expect(escalarCapa([capa], 'a', 100)[0].tam).toBeLessThanOrEqual(0.6)
    expect(escalarCapa([capa], 'a', 0.0001)[0].tam).toBeGreaterThanOrEqual(0.02)
  })

  it('rotar suma grados y normaliza a -180..180', () => {
    expect(rotarCapa([capa], 'a', 30)[0].rotacion).toBe(30)
    expect(rotarCapa([{ ...capa, rotacion: 170 }], 'a', 30)[0].rotacion).toBe(-160)
    expect(rotarCapa([{ ...capa, rotacion: -170 }], 'a', -30)[0].rotacion).toBe(160)
    expect(rotarCapa([capa], 'a', 360)[0].rotacion).toBe(0)
  })
})

describe('coordenadasExportacion', () => {
  it('lleva las fracciones del marco a pixeles de la salida', () => {
    const c = nuevaCapa('a', { x: 0.25, y: 0.75, tam: 0.1, rotacion: 90 })
    const p = coordenadasExportacion(c, SALIDA)
    expect(p.x).toBeCloseTo(270, 6)
    expect(p.y).toBeCloseTo(1012.5, 6)
    expect(p.tam).toBeCloseTo(108, 6)
    expect(p.rotacion).toBeCloseTo(Math.PI / 2, 6)
  })

  it('la vista previa y la exportacion coinciden proporcionalmente', () => {
    const c = nuevaCapa('a', { x: 0.3, y: 0.6, tam: 0.08 })
    const chico = coordenadasExportacion(c, { ancho: 270, alto: 337.5 })
    const grande = coordenadasExportacion(c, SALIDA)
    expect(grande.x / chico.x).toBeCloseTo(4, 6)
    expect(grande.y / chico.y).toBeCloseTo(4, 6)
    expect(grande.tam / chico.tam).toBeCloseTo(4, 6)
  })
})

describe('fuenteCss', () => {
  it('arma peso, tamaño y pila de la fuente elegida', () => {
    const c = nuevaCapa('a', { fuente: 'serif', peso: 700 })
    expect(fuenteCss(c, 80)).toMatch(/^700 80px .*serif/i)
    expect(fuenteCss({ ...c, fuente: 'desconocida' }, 40)).toMatch(/Figtree/)
  })
})

describe('limitesCapa y capaEnPunto', () => {
  const capa = nuevaCapa('a', { texto: 'Hola', x: 0.5, y: 0.5, tam: 0.1 })

  it('mide el texto (por lineas) y devuelve la caja en pixeles de la salida', () => {
    const l = limitesCapa(capa, SALIDA, medir)
    // tam = 108 px; "Hola" = 4 * 108 * 0.5 = 216 de ancho; una linea de 1.2 * 108
    expect(l.ancho).toBeCloseTo(216, 6)
    expect(l.alto).toBeCloseTo(108 * 1.2, 6)
    expect(l.x).toBeCloseTo(540, 6)
    expect(limitesCapa({ ...capa, texto: 'Hola\nmundo!' }, SALIDA, medir).alto).toBeCloseTo(108 * 1.2 * 2, 6)
    expect(limitesCapa({ ...capa, texto: 'Hola\nmundo!' }, SALIDA, medir).ancho).toBeCloseTo(6 * 108 * 0.5, 6)
  })

  it('el fondo suma relleno alrededor', () => {
    const sin = limitesCapa(capa, SALIDA, medir)
    const con = limitesCapa({ ...capa, fondo: { ...capa.fondo, activo: true } }, SALIDA, medir)
    expect(con.ancho).toBeGreaterThan(sin.ancho)
    expect(con.alto).toBeGreaterThan(sin.alto)
  })

  it('encuentra la capa tocada y prefiere la de arriba; fuera no hay nada', () => {
    const a = nuevaCapa('a', { texto: 'Hola', x: 0.5, y: 0.5, tam: 0.1 })
    const b = nuevaCapa('b', { texto: 'Hola', x: 0.5, y: 0.5, tam: 0.1 })
    expect(capaEnPunto([a], 0.5, 0.5, SALIDA, medir)?.id).toBe('a')
    expect(capaEnPunto([a, b], 0.5, 0.5, SALIDA, medir)?.id).toBe('b')
    expect(capaEnPunto([a], 0.02, 0.02, SALIDA, medir)).toBeNull()
  })

  it('la caja respeta la rotacion al buscar', () => {
    const girada = nuevaCapa('g', { texto: 'Holaaaaaaaa', x: 0.5, y: 0.5, tam: 0.1, rotacion: 90 })
    // 11 caracteres: ancho 594 px (casi todo el marco), alto 129.6: girada 90 grados queda alta y angosta
    expect(capaEnPunto([girada], 0.5, 0.5 + 250 / 1350, SALIDA, medir)?.id).toBe('g')
    expect(capaEnPunto([girada], 0.5 + 250 / 1080, 0.5, SALIDA, medir)).toBeNull()
  })
})

describe('dibujarCapas', () => {
  function ctxFalso() {
    return {
      calls: [],
      save: vi.fn(function () { this.calls.push('save') }),
      restore: vi.fn(function () { this.calls.push('restore') }),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillText: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      roundRect: vi.fn(),
      rect: vi.fn(),
      fill: vi.fn(),
      measureText: vi.fn((t) => ({ width: t.length * 10 })),
      set font(v) { this.fuente = v },
      set globalAlpha(v) { this.alfa = v },
      set fillStyle(v) { (this.estilos ??= []).push(v) },
      set textAlign(v) { this.alinea = v },
      set textBaseline(v) { this.base = v },
      set shadowColor(v) { this.sombraColor = v },
      set shadowBlur(v) { this.sombraDesenfoque = v },
      set shadowOffsetY(v) { this.sombraY = v },
      set letterSpacing(v) { this.espaciado = v },
    }
  }

  it('dibuja cada capa en su posicion, giro y tamaño de salida', () => {
    const ctx = ctxFalso()
    dibujarCapas(ctx, [nuevaCapa('a', { texto: 'Hola', x: 0.5, y: 0.5, tam: 0.1, rotacion: 45, color: '#ff0000', opacidad: 0.5 })], SALIDA)
    expect(ctx.translate).toHaveBeenCalledWith(540, 675)
    expect(ctx.rotate).toHaveBeenCalledWith(Math.PI / 4)
    expect(ctx.fuente).toMatch(/108px/)
    expect(ctx.alfa).toBe(0.5)
    expect(ctx.estilos).toContain('#ff0000')
    expect(ctx.fillText).toHaveBeenCalledWith('Hola', 0, expect.any(Number))
    expect(ctx.save).toHaveBeenCalledTimes(1)
    expect(ctx.restore).toHaveBeenCalledTimes(1)
  })

  it('un texto de varias lineas dibuja una linea por fillText', () => {
    const ctx = ctxFalso()
    dibujarCapas(ctx, [nuevaCapa('a', { texto: 'uno\ndos\ntres' })], SALIDA)
    expect(ctx.fillText).toHaveBeenCalledTimes(3)
    expect(ctx.fillText.mock.calls.map((c) => c[0])).toEqual(['uno', 'dos', 'tres'])
    const ys = ctx.fillText.mock.calls.map((c) => c[2])
    expect(ys[1]).toBeGreaterThan(ys[0])
  })

  it('el fondo dibuja una pastilla antes del texto con su opacidad; la sombra solo si esta activa', () => {
    const conFondo = ctxFalso()
    dibujarCapas(conFondo, [nuevaCapa('a', { texto: 'Hola', sombra: false, fondo: { activo: true, color: '#000000', opacidad: 0.6 } })], SALIDA)
    expect(conFondo.roundRect.mock.calls.length + conFondo.rect.mock.calls.length).toBe(1)
    expect(conFondo.fill).toHaveBeenCalled()
    expect(conFondo.sombraDesenfoque).toBeUndefined()
    const conSombra = ctxFalso()
    dibujarCapas(conSombra, [nuevaCapa('b', { texto: 'Hola', sombra: true })], SALIDA)
    expect(conSombra.sombraDesenfoque).toBeGreaterThan(0)
  })

  it('no dibuja capas vacias y escala con la salida', () => {
    const ctx = ctxFalso()
    dibujarCapas(ctx, [nuevaCapa('a', { texto: '   ' }), nuevaCapa('b', { texto: 'Hola', tam: 0.1 })], { ancho: 270, alto: 337.5 })
    expect(ctx.fillText).toHaveBeenCalledTimes(1)
    expect(ctx.fuente).toMatch(/27px/)
  })

  it('el espaciado entre letras va en em cuando el navegador lo soporta', () => {
    const ctx = ctxFalso()
    dibujarCapas(ctx, [nuevaCapa('a', { texto: 'Hola', espaciado: 10, tam: 0.1 })], SALIDA)
    expect(ctx.espaciado).toBe('10.8px')
  })
})

describe('stickers en el dibujo y los limites', () => {
  function ctxStickers() {
    return {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
      measureText: vi.fn((t) => ({ width: t.length * 10 })),
      set font(v) { this.fuente = v },
      set globalAlpha(v) { this.alfa = v },
      set fillStyle(v) { this.estilo = v },
      set textAlign(v) { this.alinea = v },
      set textBaseline(v) { this.base = v },
      set shadowBlur(v) { this.sombra = v },
      set shadowColor(v) {},
      set shadowOffsetY(v) {},
    }
  }
  const emoji = (cambios) => nuevaCapa('s', { tipo: 'sticker', paquete: 'emojis', stickerId: '🔥', tam: 0.2, ...cambios })

  it('un emoji se dibuja como glifo centrado con el tamaño de la salida', () => {
    const ctx = ctxStickers()
    dibujarCapas(ctx, [emoji()], SALIDA)
    expect(ctx.fillText).toHaveBeenCalledWith('🔥', 0, expect.any(Number))
    expect(ctx.fuente).toMatch(/216px/)
    expect(ctx.translate).toHaveBeenCalledWith(540, 675)
    expect(ctx.drawImage).not.toHaveBeenCalled()
  })

  it('un sticker de imagen se dibuja con drawImage al ancho de la capa, respetando la proporcion', () => {
    registrarPaquete({ id: 'pack', etiqueta: 'Pack', tipo: 'imagen', items: [{ id: 'a', etiqueta: 'A', url: '/s/a.webp' }] })
    const ctx = ctxStickers()
    const imagen = { width: 200, height: 100 }
    const capa = nuevaCapa('i', { tipo: 'sticker', paquete: 'pack', stickerId: 'a', tam: 0.2 })
    dibujarCapas(ctx, [capa], SALIDA, new Map([['pack:a', imagen]]))
    // ancho 216, alto 108 (2:1), centrado
    expect(ctx.drawImage).toHaveBeenCalledWith(imagen, -108, -54, 216, 108)
    expect(ctx.fillText).not.toHaveBeenCalled()
  })

  it('si la imagen todavia no cargo no dibuja nada ni falla', () => {
    const ctx = ctxStickers()
    dibujarCapas(ctx, [nuevaCapa('i', { tipo: 'sticker', paquete: 'pack', stickerId: 'a' })], SALIDA, new Map())
    expect(ctx.drawImage).not.toHaveBeenCalled()
    expect(ctx.fillText).not.toHaveBeenCalled()
  })

  it('un sticker de un paquete que ya no existe se omite', () => {
    const ctx = ctxStickers()
    dibujarCapas(ctx, [nuevaCapa('x', { tipo: 'sticker', paquete: 'borrado', stickerId: 'a' })], SALIDA)
    expect(ctx.fillText).not.toHaveBeenCalled()
    expect(ctx.drawImage).not.toHaveBeenCalled()
  })

  it('los limites de una imagen usan su proporcion y los de un emoji, el tamaño del glifo', () => {
    registrarPaquete({ id: 'pack', etiqueta: 'Pack', tipo: 'imagen', items: [{ id: 'a', etiqueta: 'A', url: '/s/a.webp' }] })
    const imagen = nuevaCapa('i', { tipo: 'sticker', paquete: 'pack', stickerId: 'a', tam: 0.2 })
    const l = limitesCapa(imagen, SALIDA, medir, new Map([['pack:a', { width: 200, height: 100 }]]))
    expect(l.ancho).toBeCloseTo(216, 6)
    expect(l.alto).toBeCloseTo(108, 6)
    // sin imagen cargada: cuadrado
    expect(limitesCapa(imagen, SALIDA, medir).alto).toBeCloseTo(216, 6)
    const glifo = limitesCapa(emoji(), SALIDA, medir)
    expect(glifo.alto).toBeCloseTo(216 * 1.2, 6)
  })

  it('se puede tocar un sticker de imagen aunque no tenga texto', () => {
    registrarPaquete({ id: 'pack', etiqueta: 'Pack', tipo: 'imagen', items: [{ id: 'a', etiqueta: 'A', url: '/s/a.webp' }] })
    const imagen = nuevaCapa('i', { tipo: 'sticker', paquete: 'pack', stickerId: 'a', tam: 0.2 })
    expect(capaEnPunto([imagen], 0.5, 0.5, SALIDA, medir, new Map())?.id).toBe('i')
    expect(capaEnPunto([emoji()], 0.5, 0.5, SALIDA, medir)?.id).toBe('s')
  })
})

describe('dibujarMarco', () => {
  function ctxMarco() {
    return { fillRect: vi.fn(), save: vi.fn(), restore: vi.fn(), set fillStyle(v) { this.estilo = v } }
  }
  it('ninguno no dibuja nada', () => {
    const ctx = ctxMarco()
    dibujarMarco(ctx, 'ninguno', SALIDA)
    expect(ctx.fillRect).not.toHaveBeenCalled()
  })
  it('fino dibuja cuatro bordes blancos del mismo grosor', () => {
    const ctx = ctxMarco()
    dibujarMarco(ctx, 'fino', SALIDA)
    expect(ctx.fillRect).toHaveBeenCalledTimes(4)
    expect(ctx.estilo).toBe('#ffffff')
  })
  it('polaroid deja mas margen abajo que a los costados', () => {
    const ctx = ctxMarco()
    dibujarMarco(ctx, 'polaroid', SALIDA)
    const [arriba, abajo] = ctx.fillRect.mock.calls
    expect(abajo[3]).toBeGreaterThan(arriba[3] * 2)
  })
  it('un marco desconocido no dibuja', () => {
    const ctx = ctxMarco()
    dibujarMarco(ctx, 'raro', SALIDA)
    expect(ctx.fillRect).not.toHaveBeenCalled()
  })
})
