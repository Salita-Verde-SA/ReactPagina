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

import { UMBRAL_CIERRE, desplazamientoCierre, decidirSoltar, detectarVertical, opacidadFondo } from './gestos'

describe('detectarVertical', () => {
  it('detecta abajo y arriba con el eje vertical dominante y más de 80 px', () => {
    expect(detectarVertical(10, 120, 400)).toBe('abajo')
    expect(detectarVertical(-15, -100, 400)).toBe('arriba')
    expect(UMBRAL_CIERRE).toBe(80)
  })

  it('un gesto corto no cuenta, salvo que sea rápido (velocidad)', () => {
    expect(detectarVertical(0, 60, 400)).toBeNull()
    expect(detectarVertical(0, 50, 60)).toBe('abajo')
    expect(detectarVertical(0, -45, 60)).toBe('arriba')
    expect(detectarVertical(0, 20, 10)).toBeNull() // muy corto aunque sea instantáneo
  })

  it('si domina el eje horizontal no es vertical', () => {
    expect(detectarVertical(120, 100, 300)).toBeNull()
    expect(detectarVertical(-90, 90, 300)).toBeNull()
  })

  it('un arrastre muy lento sin velocidad pero largo igual cuenta (se sigue con el dedo)', () => {
    expect(detectarVertical(0, 200, 3000)).toBe('abajo')
  })
})

describe('desplazamientoCierre y opacidadFondo (seguir el dedo al bajar)', () => {
  it('solo acompaña hacia abajo y con resistencia nula (1:1)', () => {
    expect(desplazamientoCierre(120)).toBe(120)
    expect(desplazamientoCierre(-40)).toBe(0)
    expect(desplazamientoCierre(0)).toBe(0)
  })

  it('el fondo se desvanece hasta un mínimo mientras se baja', () => {
    expect(opacidadFondo(0)).toBe(1)
    expect(opacidadFondo(150)).toBeCloseTo(0.5, 5)
    expect(opacidadFondo(10000)).toBeCloseTo(0.2, 5)
    expect(opacidadFondo(-30)).toBe(1)
  })
})

describe('decidirSoltar', () => {
  it('cierra al bajar lo suficiente o rápido, abre los comentarios al subir, y si no vuelve', () => {
    expect(decidirSoltar(0, 100, 500)).toBe('cerrar')
    expect(decidirSoltar(0, 50, 60)).toBe('cerrar')
    expect(decidirSoltar(0, -100, 500)).toBe('comentarios')
    expect(decidirSoltar(0, 40, 500)).toBe('volver')
    expect(decidirSoltar(0, -30, 500)).toBe('volver')
    expect(decidirSoltar(120, 60, 500)).toBe('volver') // domina lo horizontal: lo maneja el deslizamiento lateral
  })
})
