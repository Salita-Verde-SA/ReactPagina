import { describe, it, expect } from 'vitest'
import { CATALOGO, TIPOS_SECCION, porDefecto, moverSeccion, alternarVisible, posicionDe } from './seccionesPerfil'

describe('CATALOGO', () => {
  it('cubre los siete tipos con título, ícono y copy de vacío propio', () => {
    expect(TIPOS_SECCION).toEqual([
      'PROXIMAS', 'FUI', 'LUGARES_SEGUIDOS', 'LUGARES_FRECUENTES', 'SALIDAS_ME_GUSTAN', 'MIS_GENEROS', 'FOTOTECA',
    ])
    for (const tipo of TIPOS_SECCION) {
      expect(CATALOGO[tipo].titulo).toBeTruthy()
      expect(CATALOGO[tipo].icono).toBeTruthy()
    }
    expect(CATALOGO.LUGARES_SEGUIDOS.titulo).toBe('Lugares que sigo')
    expect(CATALOGO.PROXIMAS.titulo).toBe('Próximas salidas')
  })
})

describe('porDefecto', () => {
  it('devuelve el orden de la spec con las dos secciones antes privadas ocultas', () => {
    const lista = porDefecto()
    expect(lista.map((s) => s.tipo)).toEqual(TIPOS_SECCION)
    expect(lista.filter((s) => !s.visible).map((s) => s.tipo)).toEqual(['SALIDAS_ME_GUSTAN', 'MIS_GENEROS'])
  })

  it('devuelve una lista nueva cada vez', () => {
    expect(porDefecto()).not.toBe(porDefecto())
  })
})

describe('moverSeccion', () => {
  const lista = [{ tipo: 'A', visible: true }, { tipo: 'B', visible: false }, { tipo: 'C', visible: true }]

  it('baja y sube sin mutar la original', () => {
    const copia = JSON.parse(JSON.stringify(lista))
    expect(moverSeccion(lista, 0, 1).map((s) => s.tipo)).toEqual(['B', 'A', 'C'])
    expect(moverSeccion(lista, 2, -1).map((s) => s.tipo)).toEqual(['A', 'C', 'B'])
    expect(lista).toEqual(copia)
  })

  it('en los bordes devuelve una lista igual', () => {
    expect(moverSeccion(lista, 0, -1)).toEqual(lista)
    expect(moverSeccion(lista, 2, 1)).toEqual(lista)
    expect(moverSeccion(lista, 7, 1)).toEqual(lista)
  })
})

describe('alternarVisible', () => {
  const lista = [{ tipo: 'A', visible: true }, { tipo: 'B', visible: false }]

  it('invierte solo el tipo pedido sin mutar', () => {
    const r = alternarVisible(lista, 'B')
    expect(r).toEqual([{ tipo: 'A', visible: true }, { tipo: 'B', visible: true }])
    expect(lista[1].visible).toBe(false)
    expect(alternarVisible(lista, 'A')[0].visible).toBe(false)
  })

  it('un tipo desconocido deja la lista igual', () => {
    expect(alternarVisible(lista, 'Z')).toEqual(lista)
  })
})

describe('posicionDe', () => {
  it('es base 1 y 0 si no está', () => {
    const lista = [{ tipo: 'A' }, { tipo: 'B' }]
    expect(posicionDe(lista, 'B')).toBe(2)
    expect(posicionDe(lista, 'Z')).toBe(0)
  })
})
