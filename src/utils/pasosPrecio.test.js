import { describe, it, expect } from 'vitest'
import { PASOS_PRECIO, indiceDeFraccion, indiceDePrecio, precioDeIndice } from './pasosPrecio'

describe('pasos de precio', () => {
  it('Gratis, tres topes y Sin límite', () => {
    expect(PASOS_PRECIO.map((p) => p.etiqueta)).toEqual(['Gratis', '$5.000', '$10.000', '$20.000', 'Sin límite'])
  })

  it('precioMax -> índice exacto; vacío o ausente es Sin límite', () => {
    expect(indiceDePrecio('0')).toBe(0)
    expect(indiceDePrecio(0)).toBe(0)
    expect(indiceDePrecio('5000')).toBe(1)
    expect(indiceDePrecio(20000)).toBe(3)
    expect(indiceDePrecio(undefined)).toBe(4)
    expect(indiceDePrecio('')).toBe(4)
    expect(indiceDePrecio(null)).toBe(4)
  })

  it('un valor intermedio cae en el paso más cercano; basura es Sin límite', () => {
    expect(indiceDePrecio('7000')).toBe(1)
    expect(indiceDePrecio('8000')).toBe(2)
    expect(indiceDePrecio('99999')).toBe(3)
    expect(indiceDePrecio('abc')).toBe(4)
    expect(indiceDePrecio('-5')).toBe(4)
  })

  it('índice -> precioMax (string) y Sin límite -> undefined; ida y vuelta', () => {
    expect(precioDeIndice(0)).toBe('0')
    expect(precioDeIndice(2)).toBe('10000')
    expect(precioDeIndice(4)).toBeUndefined()
    for (let i = 0; i < PASOS_PRECIO.length; i++) expect(indiceDePrecio(precioDeIndice(i))).toBe(i)
  })

  it('el índice se acota al rango', () => {
    expect(precioDeIndice(-3)).toBe('0')
    expect(precioDeIndice(99)).toBeUndefined()
  })

  it('posición en la pista -> paso más cercano', () => {
    expect(indiceDeFraccion(0)).toBe(0)
    expect(indiceDeFraccion(0.12)).toBe(0)
    expect(indiceDeFraccion(0.2)).toBe(1)
    expect(indiceDeFraccion(0.5)).toBe(2)
    expect(indiceDeFraccion(0.9)).toBe(4)
    expect(indiceDeFraccion(2)).toBe(4)
    expect(indiceDeFraccion(-1)).toBe(0)
    expect(indiceDeFraccion(NaN)).toBe(0)
  })
})
