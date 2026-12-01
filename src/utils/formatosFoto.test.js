import { describe, expect, it } from 'vitest'
import { ASPECTO, SALIDA, estadoInicial, matrizExportacion, mover, normalizarRecorte, rectRecorte } from './edicionFoto'
import { EVENTO_PORTADA, FOTOTECA, FORMATOS, LUGAR_LOGO, LUGAR_PORTADA, aspectoDe } from './formatosFoto'

const aplicar = ([a, b, c, d, e, f], x, y) => ({ x: a * x + c * y + e, y: b * x + d * y + f })

describe('formatos de foto', () => {
  it('la Fototeca es el defecto y conserva 4:5 a 1080x1350 con todas las herramientas', () => {
    expect(FOTOTECA.salida).toEqual(SALIDA)
    expect(aspectoDe(FOTOTECA)).toBeCloseTo(ASPECTO, 10)
    expect(aspectoDe()).toBeCloseTo(ASPECTO, 10)
    expect(FOTOTECA).toMatchObject({ leyenda: true, capas: true, borradores: true, circular: false })
  })

  it('cada formato fija su salida exacta', () => {
    expect(EVENTO_PORTADA.salida).toEqual({ ancho: 1080, alto: 1350 })
    expect(LUGAR_LOGO.salida).toEqual({ ancho: 512, alto: 512 })
    expect(LUGAR_PORTADA.salida).toEqual({ ancho: 1600, alto: 1000 })
    expect(aspectoDe(LUGAR_LOGO)).toBe(1)
    expect(aspectoDe(LUGAR_PORTADA)).toBeCloseTo(1.6, 10)
  })

  it('solo la Fototeca ofrece leyenda, capas y borradores; solo el logo es circular', () => {
    for (const f of [EVENTO_PORTADA, LUGAR_LOGO, LUGAR_PORTADA]) {
      expect(f).toMatchObject({ leyenda: false, capas: false, borradores: false })
    }
    expect(LUGAR_LOGO.circular).toBe(true)
    expect([EVENTO_PORTADA, LUGAR_PORTADA, FOTOTECA].some((f) => f.circular)).toBe(false)
  })

  it('los ids son únicos y el índice los encuentra', () => {
    const ids = Object.values(FORMATOS).map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(FORMATOS['lugar-logo']).toBe(LUGAR_LOGO)
  })

  it('los formatos no se pueden modificar', () => {
    expect(Object.isFrozen(LUGAR_LOGO)).toBe(true)
    expect(Object.isFrozen(LUGAR_LOGO.salida)).toBe(true)
  })
})

describe('recorte según el formato', () => {
  const base = estadoInicial()

  it('sin formato el marco es 4:5, como siempre', () => {
    const r = rectRecorte(4000, 3000, base)
    expect(r.ancho / r.alto).toBeCloseTo(0.8, 6)
    expect(r.alto).toBeCloseTo(3000, 6)
  })

  it('el logo recorta un cuadrado del mayor tamaño que entra', () => {
    const r = rectRecorte(4000, 3000, base, aspectoDe(LUGAR_LOGO))
    expect(r.ancho).toBeCloseTo(3000, 6)
    expect(r.alto).toBeCloseTo(3000, 6)
    expect(r.x).toBeCloseTo(500, 6) // centrado
  })

  it('la portada de lugar recorta 16:10 y en una foto vertical entra a lo ancho', () => {
    const horizontal = rectRecorte(4000, 3000, base, aspectoDe(LUGAR_PORTADA))
    expect(horizontal.ancho / horizontal.alto).toBeCloseTo(1.6, 6)
    expect(horizontal.ancho).toBeCloseTo(4000, 6)
    const vertical = rectRecorte(1000, 2000, base, aspectoDe(LUGAR_PORTADA))
    expect(vertical.ancho).toBeCloseTo(1000, 6)
    expect(vertical.alto).toBeCloseTo(625, 6)
  })

  it('el zoom achica el marco manteniendo la proporción del formato', () => {
    const r = rectRecorte(4000, 3000, { ...base, zoom: 2 }, aspectoDe(LUGAR_LOGO))
    expect(r.ancho).toBeCloseTo(1500, 6)
    expect(r.alto).toBeCloseTo(1500, 6)
  })

  it('mover y normalizar mantienen el marco dentro de la imagen con la proporción dada', () => {
    const aspecto = aspectoDe(LUGAR_LOGO)
    const movido = mover(4000, 3000, base, 5, 5, aspecto)
    const r = rectRecorte(4000, 3000, movido, aspecto)
    expect(r.x + r.ancho).toBeLessThanOrEqual(4000 + 1e-6)
    expect(r.y).toBeGreaterThanOrEqual(-1e-6)
    expect(r.x).toBeCloseTo(1000, 6) // pegado a la derecha: 4000 - 3000
    const normalizado = normalizarRecorte(4000, 3000, { ...base, cx: -3 }, aspecto)
    expect(rectRecorte(4000, 3000, normalizado, aspecto).x).toBeCloseTo(0, 6)
  })

  it('la matriz de exportación lleva el marco exacto a la salida del formato', () => {
    const salida = LUGAR_LOGO.salida
    const m = matrizExportacion(4000, 3000, base, salida)
    // el cuadrado de 3000 px centrado: su esquina superior izquierda (500, 0) va a (0, 0) y la inferior derecha a (512, 512)
    expect(aplicar(m, 500, 0).x).toBeCloseTo(0, 6)
    expect(aplicar(m, 500, 0).y).toBeCloseTo(0, 6)
    expect(aplicar(m, 3500, 3000).x).toBeCloseTo(512, 6)
    expect(aplicar(m, 3500, 3000).y).toBeCloseTo(512, 6)
  })

  it('la matriz de exportación de una portada 16:10 llena 1600x1000', () => {
    const m = matrizExportacion(4000, 3000, base, LUGAR_PORTADA.salida)
    // marco: 4000 x 2500 centrado en y (y0 = 250)
    expect(aplicar(m, 0, 250).x).toBeCloseTo(0, 6)
    expect(aplicar(m, 4000, 2750).x).toBeCloseTo(1600, 6)
    expect(aplicar(m, 4000, 2750).y).toBeCloseTo(1000, 6)
  })

  it('sin salida explícita sigue siendo 4:5 a 1080x1350', () => {
    const m = matrizExportacion(4000, 3000, base)
    const r = rectRecorte(4000, 3000, base)
    expect(aplicar(m, r.x + r.ancho, r.y + r.alto).x).toBeCloseTo(1080, 6)
    expect(aplicar(m, r.x + r.ancho, r.y + r.alto).y).toBeCloseTo(1350, 6)
  })
})
