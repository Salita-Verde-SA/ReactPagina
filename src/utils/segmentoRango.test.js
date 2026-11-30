import { describe, expect, it } from 'vitest'
import { segmentoRango } from './segmentoRango'

describe('segmentoRango', () => {
  it('en un control bipolar el tramo sale del centro hacia el valor', () => {
    expect(segmentoRango(50, -100, 100, 0)).toEqual({ desde: 50, hasta: 75 })
    expect(segmentoRango(-50, -100, 100, 0)).toEqual({ desde: 25, hasta: 50 })
  })

  it('en el neutro el tramo es un punto', () => {
    expect(segmentoRango(0, -50, 50, 0)).toEqual({ desde: 50, hasta: 50 })
  })

  it('en un control de 0 a max el tramo sale del inicio', () => {
    expect(segmentoRango(40, 0, 100, 0)).toEqual({ desde: 0, hasta: 40 })
    expect(segmentoRango(0, 0, 100, 0)).toEqual({ desde: 0, hasta: 0 })
  })

  it('el zoom (1 a 4, neutro 1) llena desde el inicio', () => {
    expect(segmentoRango(2.5, 1, 4, 1)).toEqual({ desde: 0, hasta: 50 })
    expect(segmentoRango(1, 1, 4, 1)).toEqual({ desde: 0, hasta: 0 })
  })

  it('enderezar (-15 a 15) parte del centro y respeta el signo', () => {
    expect(segmentoRango(7.5, -15, 15, 0)).toEqual({ desde: 50, hasta: 75 })
    expect(segmentoRango(-15, -15, 15, 0)).toEqual({ desde: 0, hasta: 50 })
  })

  it('acota los valores fuera de rango', () => {
    expect(segmentoRango(500, -100, 100, 0)).toEqual({ desde: 50, hasta: 100 })
    expect(segmentoRango(-500, 0, 100, 0)).toEqual({ desde: 0, hasta: 0 })
  })
})
