import { describe, it, expect } from 'vitest'
import { detectarDeslizamiento } from './gestos'

describe('detectarDeslizamiento', () => {
  it('detecta izquierda y derecha pasados los 50 px con el eje horizontal dominante', () => {
    expect(detectarDeslizamiento(-80, 10, 200)).toBe('izquierda')
    expect(detectarDeslizamiento(60, -20, 200)).toBe('derecha')
    expect(detectarDeslizamiento(-51, 0, 100)).toBe('izquierda')
  })

  it('no detecta nada si es corto (50 px o menos)', () => {
    expect(detectarDeslizamiento(50, 0, 100)).toBeNull()
    expect(detectarDeslizamiento(-30, 5, 100)).toBeNull()
    expect(detectarDeslizamiento(0, 0, 100)).toBeNull()
  })

  it('no detecta nada si el movimiento vertical domina', () => {
    expect(detectarDeslizamiento(60, 90, 200)).toBeNull()
    expect(detectarDeslizamiento(-70, -70, 200)).toBeNull()
  })

  it('ignora gestos demasiado lentos (arrastre largo, no deslizamiento)', () => {
    expect(detectarDeslizamiento(-120, 0, 1500)).toBeNull()
  })
})
