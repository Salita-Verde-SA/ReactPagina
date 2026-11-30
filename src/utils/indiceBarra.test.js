import { describe, it, expect } from 'vitest'
import { indiceBarraActivo } from './indiceBarra'

describe('indiceBarraActivo', () => {
  it.each([
    ['/', false, 0],
    ['/mensajes', false, 2],
    ['/mensajes/abc', false, 2],
    ['/carrito', false, 3],
    ['/perfil', false, 4],
    ['/perfil/editar', false, 4],
    ['/evento/1', false, -1],
    ['/buscar', false, -1],
  ])('%s (buscando=%s) -> %i', (ruta, buscando, esperado) => {
    expect(indiceBarraActivo(ruta, buscando)).toBe(esperado)
  })

  it('buscando gana sobre la ruta', () => {
    expect(indiceBarraActivo('/', true)).toBe(1)
    expect(indiceBarraActivo('/carrito', true)).toBe(1)
  })
})

import { origenGota, esExtremoBarra } from './indiceBarra'

describe('origenGota (estira hacia el centro en los extremos)', () => {
  it.each([
    [4, 1, 'right'],
    [4, -1, 'right'],
    [0, -1, 'left'],
    [0, 1, 'left'],
    [2, 1, 'left'],
    [2, -1, 'right'],
    [3, 1, 'left'],
  ])('destino %i dir %i -> %s', (indice, dir, esperado) => {
    expect(origenGota(indice, dir)).toBe(esperado)
  })

  it('los extremos no rebasan (sin overshoot)', () => {
    expect(esExtremoBarra(0)).toBe(true)
    expect(esExtremoBarra(4)).toBe(true)
    expect(esExtremoBarra(2)).toBe(false)
    expect(esExtremoBarra(-1)).toBe(false)
  })
})
