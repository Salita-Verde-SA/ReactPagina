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
