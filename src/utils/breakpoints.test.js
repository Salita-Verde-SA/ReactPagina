import { describe, it, expect } from 'vitest'
import { BREAKPOINTS, esMovil } from './breakpoints'

describe('BREAKPOINTS', () => {
  it('define los tres cortes estándar', () => {
    expect(BREAKPOINTS).toEqual({ sm: 480, md: 768, lg: 1024 })
  })
})

describe('esMovil', () => {
  it.each([320, 375, 767])('es true con %i px', (ancho) => {
    expect(esMovil(ancho)).toBe(true)
  })

  it.each([768, 1024, 1280])('es false con %i px', (ancho) => {
    expect(esMovil(ancho)).toBe(false)
  })

  it('usa window.innerWidth por defecto', () => {
    const original = window.innerWidth
    window.innerWidth = 500
    expect(esMovil()).toBe(true)
    window.innerWidth = 900
    expect(esMovil()).toBe(false)
    window.innerWidth = original
  })
})
