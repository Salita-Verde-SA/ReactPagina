import { describe, it, expect } from 'vitest'
import { rutaRedireccionSegura } from './redireccion'

describe('rutaRedireccionSegura', () => {
  it.each([
    ['/carrito', '/carrito'],
    ['/evento/abc?x=1#y', '/evento/abc?x=1#y'],
    ['/', '/'],
  ])('acepta la ruta interna %s', (entrada, esperado) => {
    expect(rutaRedireccionSegura(entrada)).toBe(esperado)
  })

  it.each([
    ['//evil.com'],
    ['https://evil.com'],
    ['http://evil.com/x'],
    ['evil.com'],
    ['/\\evil.com'],
    [''],
    [null],
    [undefined],
  ])('rechaza %s y usa /', (entrada) => {
    expect(rutaRedireccionSegura(entrada)).toBe('/')
  })

  it('permite indicar otro valor por defecto', () => {
    expect(rutaRedireccionSegura('//x', '/inicio')).toBe('/inicio')
  })
})
