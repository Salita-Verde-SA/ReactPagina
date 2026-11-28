import { describe, it, expect } from 'vitest'
import { posicionesCoverflow } from './coverflow'

describe('posicionesCoverflow', () => {
  it('en el medio devuelve activo +-2 con su desfase', () => {
    expect(posicionesCoverflow(5, 10)).toEqual([
      { indice: 3, desfase: -2 },
      { indice: 4, desfase: -1 },
      { indice: 5, desfase: 0 },
      { indice: 6, desfase: 1 },
      { indice: 7, desfase: 2 },
    ])
  })

  it('en los bordes no inventa índices fuera de rango', () => {
    expect(posicionesCoverflow(0, 10).map((p) => p.indice)).toEqual([0, 1, 2])
    expect(posicionesCoverflow(9, 10).map((p) => p.indice)).toEqual([7, 8, 9])
  })

  it('con pocas fotos devuelve solo las que hay y con una sola, solo la activa', () => {
    expect(posicionesCoverflow(1, 2)).toEqual([
      { indice: 0, desfase: -1 },
      { indice: 1, desfase: 0 },
    ])
    expect(posicionesCoverflow(0, 1)).toEqual([{ indice: 0, desfase: 0 }])
  })

  it('sin fotos o con un activo inválido devuelve vacío; el alcance es configurable', () => {
    expect(posicionesCoverflow(0, 0)).toEqual([])
    expect(posicionesCoverflow(7, 3)).toEqual([])
    expect(posicionesCoverflow(-1, 3)).toEqual([])
    expect(posicionesCoverflow(5, 10, 1).map((p) => p.desfase)).toEqual([-1, 0, 1])
  })
})
