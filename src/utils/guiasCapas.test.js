import { describe, expect, it } from 'vitest'
import { ajustarAngulo, ajustarEscala, ajustarPosicion, cajaAlineada } from './guiasCapas'

// Marco de 400 x 500 px: 6 px de umbral = 0,015 del ancho y 0,012 del alto
const MARCO = { ancho: 400, alto: 500 }
const caja = { ancho: 0.2, alto: 0.1 }

describe('cajaAlineada', () => {
  it('sin giro es la misma caja', () => {
    expect(cajaAlineada(0.2, 0.1, 0)).toEqual({ ancho: 0.2, alto: 0.1 })
  })
  it('a 90 grados intercambia los lados', () => {
    const r = cajaAlineada(0.2, 0.1, 90)
    expect(r.ancho).toBeCloseTo(0.1, 6)
    expect(r.alto).toBeCloseTo(0.2, 6)
  })
  it('a 45 grados envuelve el rectangulo girado', () => {
    const r = cajaAlineada(0.2, 0.1, 45)
    expect(r.ancho).toBeCloseTo((0.2 + 0.1) * Math.SQRT1_2, 6)
    expect(r.alto).toBeCloseTo(r.ancho, 6)
  })
})

describe('ajustarPosicion: centro del marco', () => {
  it('pega al centro vertical y horizontal dentro de ~6 px (en px del marco, no en fraccion)', () => {
    const r = ajustarPosicion({ x: 0.5 + 5 / 400, y: 0.5 - 5 / 500, ...caja }, { marco: MARCO })
    expect(r.x).toBe(0.5)
    expect(r.y).toBe(0.5)
    expect(r.guias).toEqual(expect.arrayContaining([{ eje: 'x', pos: 0.5, tipo: 'centro' }, { eje: 'y', pos: 0.5, tipo: 'centro' }]))
  })

  it('fuera del umbral no toca nada ni dibuja guias', () => {
    const entrada = { x: 0.5 + 8 / 400, y: 0.5 + 8 / 500, ...caja }
    const r = ajustarPosicion(entrada, { marco: MARCO })
    expect(r.x).toBeCloseTo(entrada.x, 10)
    expect(r.y).toBeCloseTo(entrada.y, 10)
    expect(r.guias).toEqual([])
  })

  it('el umbral es en pixeles: un marco chico (vista previa) ajusta mas fraccion que uno grande', () => {
    const cerca = { x: 0.5 + 0.02, y: 0.9, ...caja }
    expect(ajustarPosicion(cerca, { marco: { ancho: 200, alto: 250 } }).x).toBe(0.5)
    expect(ajustarPosicion(cerca, { marco: { ancho: 1080, alto: 1350 } }).x).toBeCloseTo(0.52, 10)
  })

  it('ajusta cada eje por separado', () => {
    const r = ajustarPosicion({ x: 0.5 + 2 / 400, y: 0.8, ...caja }, { marco: MARCO })
    expect(r.x).toBe(0.5)
    expect(r.y).toBeCloseTo(0.8, 10)
    expect(r.guias.every((g) => g.eje === 'x')).toBe(true)
  })

  it('Alt (desactivado) deja todo como esta', () => {
    const entrada = { x: 0.5 + 2 / 400, y: 0.5, ...caja }
    const r = ajustarPosicion(entrada, { marco: MARCO, desactivado: true })
    expect(r.x).toBeCloseTo(entrada.x, 10)
    expect(r.y).toBe(0.5)
    expect(r.guias).toEqual([])
  })
})

describe('ajustarPosicion: margenes seguros', () => {
  it('pega el borde de la capa al 5 % del borde del marco', () => {
    // borde izquierdo = x - 0,1; queremos 0,05 -> x = 0,15
    const r = ajustarPosicion({ x: 0.15 + 3 / 400, y: 0.7, ...caja }, { marco: MARCO })
    expect(r.x).toBeCloseTo(0.15, 10)
    expect(r.guias).toContainEqual({ eje: 'x', pos: 0.05, tipo: 'margen' })
  })

  it('tambien el derecho, el de arriba y el de abajo', () => {
    expect(ajustarPosicion({ x: 0.85 - 2 / 400, y: 0.7, ...caja }, { marco: MARCO }).x).toBeCloseTo(0.85, 10)
    expect(ajustarPosicion({ x: 0.7, y: 0.1 + 3 / 500, ...caja }, { marco: MARCO }).y).toBeCloseTo(0.1, 10)
    const abajo = ajustarPosicion({ x: 0.7, y: 0.9 - 3 / 500, ...caja }, { marco: MARCO })
    expect(abajo.y).toBeCloseTo(0.9, 10)
    expect(abajo.guias).toContainEqual({ eje: 'y', pos: 0.95, tipo: 'margen' })
  })

  it('el margen es configurable', () => {
    const r = ajustarPosicion({ x: 0.2 + 2 / 400, y: 0.7, ...caja }, { marco: MARCO, margen: 0.1 })
    expect(r.x).toBeCloseTo(0.2, 10)
  })

  it('el centro gana si esta mas cerca que un margen', () => {
    const r = ajustarPosicion({ x: 0.5 + 1 / 400, y: 0.7, ancho: 0.8, alto: 0.1 }, { marco: MARCO })
    expect(r.x).toBe(0.5)
    expect(r.guias[0].tipo).toBe('centro')
  })
})

describe('ajustarPosicion: otras capas', () => {
  const otra = { x: 0.3, y: 0.3, ancho: 0.2, alto: 0.1 }

  it('alinea el centro con el de otra capa y marca la guia', () => {
    const r = ajustarPosicion({ x: 0.3 + 4 / 400, y: 0.8, ...caja }, { marco: MARCO, otras: [otra] })
    expect(r.x).toBeCloseTo(0.3, 10)
    expect(r.guias).toContainEqual({ eje: 'x', pos: 0.3, tipo: 'capa' })
  })

  it('alinea bordes: el izquierdo con el izquierdo de la otra', () => {
    // borde izquierdo de la otra: 0,2; el mio = x - 0,1 -> x = 0,3 pero ese es el centro... uso una caja distinta
    const r = ajustarPosicion({ x: 0.45 + 3 / 400, y: 0.8, ancho: 0.5, alto: 0.1 }, { marco: MARCO, otras: [otra] })
    // el borde izquierdo (x - 0,25) queda en 0,2 cuando x = 0,45
    expect(r.x).toBeCloseTo(0.45, 10)
    expect(r.guias).toContainEqual({ eje: 'x', pos: 0.2, tipo: 'capa' })
  })

  it('tambien en vertical', () => {
    const r = ajustarPosicion({ x: 0.8, y: 0.3 - 4 / 500, ...caja }, { marco: MARCO, otras: [otra] })
    expect(r.y).toBeCloseTo(0.3, 10)
    expect(r.guias).toContainEqual({ eje: 'y', pos: 0.3, tipo: 'capa' })
  })

  it('elige el candidato mas cercano', () => {
    const cerca = { x: 0.5 - 2 / 400, y: 0.3, ancho: 0.1, alto: 0.1 }
    // el centro del marco esta a 2 px; la otra capa (x 0,3) esta lejos
    expect(ajustarPosicion(cerca, { marco: MARCO, otras: [otra] }).x).toBe(0.5)
  })
})

describe('ajustarAngulo', () => {
  it('pega a multiplos de 45 dentro de 4 grados', () => {
    for (const [entrada, esperado] of [[3, 0], [-3.5, 0], [42, 45], [48.5, 45], [88, 90], [93, 90], [133, 135], [177, 180], [-177, -180], [-92, -90], [-44, -45]]) {
      const r = ajustarAngulo(entrada)
      expect(r.angulo, String(entrada)).toBe(esperado)
      expect(r.ajustado, String(entrada)).toBe(true)
    }
  })

  it('fuera del umbral queda igual', () => {
    for (const entrada of [10, 20.5, -30, 60, 100, 160]) {
      const r = ajustarAngulo(entrada)
      expect(r.angulo).toBe(entrada)
      expect(r.ajustado).toBe(false)
    }
  })

  it('normaliza vueltas completas a -180..180', () => {
    expect(ajustarAngulo(361).angulo).toBe(0)
    expect(ajustarAngulo(-359).angulo).toBe(0)
    expect(ajustarAngulo(450).angulo).toBe(90)
    expect(ajustarAngulo(200).angulo).toBe(-160)
  })

  it('el umbral y Alt se pueden cambiar', () => {
    expect(ajustarAngulo(6, { umbral: 8 }).angulo).toBe(0)
    expect(ajustarAngulo(3, { desactivado: true })).toEqual({ angulo: 3, ajustado: false })
  })
})

describe('ajustarEscala', () => {
  it('pega al 100 % (tamaño por defecto) dentro de ±3 %', () => {
    expect(ajustarEscala(0.0815, 0.08)).toEqual({ tam: 0.08, ajustado: true })
    expect(ajustarEscala(0.0781, 0.08)).toEqual({ tam: 0.08, ajustado: true })
  })
  it('fuera queda igual y Alt lo anula', () => {
    expect(ajustarEscala(0.09, 0.08)).toEqual({ tam: 0.09, ajustado: false })
    expect(ajustarEscala(0.0805, 0.08, { desactivado: true })).toEqual({ tam: 0.0805, ajustado: false })
  })
})
