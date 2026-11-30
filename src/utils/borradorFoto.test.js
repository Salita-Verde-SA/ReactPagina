import { describe, expect, it } from 'vitest'
import { estadoInicial } from './edicionFoto'
import { VERSION_BORRADOR, estadoParaBorrador, restaurarBorrador } from './borradorFoto'

const capaTexto = { id: 'capa-1', tipo: 'texto', texto: 'Hola', x: 0.3, y: 0.7, tam: 0.1, rotacion: 15, fuente: 'serif', peso: 900, color: '#ff0000', alineacion: 'izq', espaciado: 4, opacidad: 0.8, fondo: { activo: true, color: '#000000', opacidad: 0.5 }, sombra: false }
const capaSticker = { id: 'capa-2', tipo: 'sticker', paquete: 'emojis', stickerId: '🔥', texto: '', x: 0.5, y: 0.5, tam: 0.2, rotacion: 0, fuente: 'figtree', peso: 700, color: '#ffffff', alineacion: 'centro', espaciado: 0, opacidad: 1, fondo: { activo: false, color: '#000000', opacidad: 0.55 }, sombra: true }

describe('estadoParaBorrador', () => {
  it('serializa todo el estado de edicion mas la descripcion y la version', () => {
    const e = { ...estadoInicial(), giro: 90, espejo: true, zoom: 2, brillo: 10, filtro: 'cine', curvaMedios: 12, marco: 'polaroid', capas: [capaTexto, capaSticker] }
    const json = estadoParaBorrador(e, '  Mi foto  ')
    expect(json).toMatchObject({ v: VERSION_BORRADOR, giro: 90, espejo: true, zoom: 2, brillo: 10, filtro: 'cine', curvaMedios: 12, marco: 'polaroid', leyenda: 'Mi foto' })
    expect(json.capas).toHaveLength(2)
  })

  it('es JSON puro: sobrevive a un viaje por JSON.stringify sin cambios', () => {
    const e = { ...estadoInicial(), capas: [capaTexto, capaSticker], temperatura: -20 }
    const json = estadoParaBorrador(e, 'x')
    expect(JSON.parse(JSON.stringify(json))).toEqual(json)
  })

  it('cabe holgado en los 32 KB aun con muchas capas', () => {
    const muchas = Array.from({ length: 40 }, (_, i) => ({ ...capaTexto, id: `capa-${i}`, texto: 'x'.repeat(120) }))
    const tam = new TextEncoder().encode(JSON.stringify(estadoParaBorrador({ ...estadoInicial(), capas: muchas }, 'y'.repeat(140)))).length
    expect(tam).toBeLessThan(32 * 1024)
  })

  it('no usa claves que el servidor rechaza ($, __proto__, con punto)', () => {
    const claves = []
    const recorrer = (o) => {
      if (Array.isArray(o)) o.forEach(recorrer)
      else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { claves.push(k); recorrer(v) })
    }
    recorrer(estadoParaBorrador({ ...estadoInicial(), capas: [capaTexto, capaSticker] }, 'a'))
    for (const k of claves) {
      expect(k.startsWith('$')).toBe(false)
      expect(k.includes('.')).toBe(false)
      expect(['__proto__', 'constructor', 'prototype', '']).not.toContain(k)
    }
  })
})

describe('restaurarBorrador', () => {
  it('ida y vuelta: restaura exactamente lo guardado', () => {
    const e = { ...estadoInicial(), giro: 270, espejo: true, zoom: 1.7, cx: 0.4, cy: 0.6, angulo: -6, brillo: -12, contraste: 8, saturacion: 4, luces: 10, sombras: 20, temperatura: 5, tinte: -3, vibrancia: 25, nitidez: 30, vineta: 15, grano: 9, curvaSombras: -10, curvaMedios: 12, curvaLuces: 5, filtro: 'vintage', marco: 'grueso', capas: [capaTexto, capaSticker] }
    const { estado, leyenda } = restaurarBorrador(JSON.parse(JSON.stringify(estadoParaBorrador(e, 'Atardecer'))))
    expect(estado).toEqual(e)
    expect(leyenda).toBe('Atardecer')
  })

  it('un JSON vacio o con basura devuelve el estado inicial', () => {
    for (const malo of [null, undefined, 5, 'x', [], {}]) {
      const { estado, leyenda } = restaurarBorrador(malo)
      expect(estado).toEqual(estadoInicial())
      expect(leyenda).toBe('')
    }
  })

  it('descarta claves desconocidas, tipos equivocados y valores fuera de rango', () => {
    const { estado } = restaurarBorrador({ v: 1, giro: 45, zoom: 99, angulo: 80, brillo: 500, contraste: 'mucho', filtro: 'no-existe', marco: 'raro', espejo: 'si', extra: 1, cx: -4, grano: -2 })
    expect(estado.giro).toBe(0)
    expect(estado.zoom).toBe(4)
    expect(estado.angulo).toBe(15)
    expect(estado.brillo).toBe(50)
    expect(estado.contraste).toBe(0)
    expect(estado.filtro).toBe('original')
    expect(estado.marco).toBe('ninguno')
    expect(estado.espejo).toBe(false)
    expect(estado.cx).toBe(0)
    expect(estado.grano).toBe(0)
    expect(estado).not.toHaveProperty('extra')
  })

  it('las capas invalidas se descartan y las validas se normalizan', () => {
    const { estado } = restaurarBorrador({
      v: 1,
      capas: [capaTexto, null, 'x', { id: 'a', tipo: 'otro' }, { id: 'b', tipo: 'texto', texto: 'n'.repeat(5000), x: 7, y: -2, tam: 9, rotacion: 400, fuente: 'inventada', peso: 123, color: 'rojo', alineacion: 'arriba', opacidad: 5, espaciado: 900, fondo: { activo: 1, color: 'x', opacidad: -1 }, sombra: 'si' }, { id: 'c', tipo: 'sticker', paquete: 7, stickerId: '🔥' }, capaSticker],
    })
    expect(estado.capas.map((c) => c.id)).toEqual(['capa-1', 'b', 'capa-2'])
    const b = estado.capas[1]
    expect(b.texto.length).toBeLessThanOrEqual(120)
    expect(b.x).toBe(1)
    expect(b.y).toBe(0)
    expect(b.tam).toBeLessThanOrEqual(0.6)
    expect(b.rotacion).toBeGreaterThanOrEqual(-180)
    expect(b.rotacion).toBeLessThanOrEqual(180)
    expect(b.fuente).toBe('figtree')
    expect(b.peso).toBe(700)
    expect(b.color).toBe('#ffffff')
    expect(b.alineacion).toBe('centro')
    expect(b.opacidad).toBe(1)
    expect(b.fondo.activo).toBe(false)
    expect(b.sombra).toBe(true)
  })

  it('limita la cantidad de capas y la leyenda a 140', () => {
    const muchas = Array.from({ length: 80 }, (_, i) => ({ ...capaTexto, id: `capa-${i}` }))
    const { estado, leyenda } = restaurarBorrador({ v: 1, capas: muchas, leyenda: 'z'.repeat(500) })
    expect(estado.capas.length).toBeLessThanOrEqual(50)
    expect(leyenda).toHaveLength(140)
  })

  it('un borrador de una version futura igual se restaura con lo que se entiende', () => {
    const { estado } = restaurarBorrador({ v: 99, zoom: 2 })
    expect(estado.zoom).toBe(2)
  })
})
