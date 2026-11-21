import { describe, it, expect } from 'vitest'
import { parsearColor, componer, luminancia, ratioContraste, aHex } from './contraste'

describe('parsearColor', () => {
  it('lee hex de 3, 6 y 8 dígitos', () => {
    expect(parsearColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 })
    expect(parsearColor('#2ad46a')).toEqual({ r: 42, g: 212, b: 106, a: 1 })
    expect(parsearColor('#00000080')).toEqual({ r: 0, g: 0, b: 0, a: 128 / 255 })
  })
  it('lee rgb() y rgba()', () => {
    expect(parsearColor('rgb(18, 18, 18)')).toEqual({ r: 18, g: 18, b: 18, a: 1 })
    expect(parsearColor('rgba(18,18,18,.62)')).toEqual({ r: 18, g: 18, b: 18, a: 0.62 })
  })
  it('lanza con el valor cuando es inválido', () => {
    expect(() => parsearColor('azul')).toThrow(/azul/)
    expect(() => parsearColor('#12')).toThrow(/#12/)
  })
})

describe('componer', () => {
  it('compone un color translúcido sobre un fondo', () => {
    expect(componer('rgba(18,18,18,.62)', '#808080')).toBe('#3c3c3c')
    expect(componer('rgba(255,255,255,.5)', '#000000')).toBe('#808080')
  })
  it('un color opaco no cambia', () => {
    expect(componer('#123456', '#ffffff')).toBe('#123456')
  })
})

describe('ratioContraste', () => {
  it('blanco sobre negro es 21 y es simétrico', () => {
    expect(ratioContraste('#fff', '#000')).toBe(21)
    expect(ratioContraste('#000', '#fff')).toBe(21)
  })
  it('mismo color es 1', () => {
    expect(ratioContraste('#777', '#777')).toBe(1)
  })
  it('verde-tinta sobre verde de marca supera 8.7', () => {
    expect(ratioContraste('#04210f', '#2ad46a')).toBeGreaterThanOrEqual(8.7)
  })
  it('documenta D3: el verde del mockup claro no llega a 4.5 sobre elevado-hover', () => {
    expect(ratioContraste('#0f7a3a', '#dfe2ea')).toBeLessThan(4.5)
    expect(ratioContraste('#0b6b32', '#dadae0')).toBeGreaterThanOrEqual(4.5)
  })
})

describe('luminancia y aHex', () => {
  it('extremos', () => {
    expect(luminancia('#000')).toBe(0)
    expect(luminancia('#fff')).toBe(1)
  })
  it('aHex redondea y rellena', () => {
    expect(aHex({ r: 0, g: 5, b: 255.4 })).toBe('#0005ff')
  })
})
