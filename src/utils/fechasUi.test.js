import { describe, it, expect } from 'vitest'
import { fechaCorta, fechaDatoClave } from './fechasUi'

const hoy = new Date(2026, 8, 14, 10, 0) // lunes 14/09/2026

describe('fechaCorta', () => {
  it('muestra "Hoy" para el mismo día', () => {
    expect(fechaCorta('2026-09-14T22:00:00', hoy)).toBe('Hoy')
  })
  it('muestra día abreviado y dd/mm para otros días', () => {
    expect(fechaCorta('2026-09-20T22:00:00', hoy)).toBe('Dom 20/09')
    expect(fechaCorta('2026-12-05T01:30:00', hoy)).toBe('Sáb 05/12')
  })
  it('devuelve vacío si la fecha falta o es inválida', () => {
    expect(fechaCorta(undefined, hoy)).toBe('')
    expect(fechaCorta('nada', hoy)).toBe('')
  })
})

describe('fechaDatoClave', () => {
  it('día de la semana, día y mes cortos: "Sáb 29 nov"', () => {
    expect(fechaDatoClave('2026-11-28T23:30:00')).toBe('Sáb 28 nov')
    expect(fechaDatoClave('2026-12-05T22:00:00')).toBe('Sáb 5 dic')
    expect(fechaDatoClave('2026-01-02T10:00:00')).toBe('Vie 2 ene')
  })

  it('vacío si la fecha falta o es inválida', () => {
    expect(fechaDatoClave('')).toBe('')
    expect(fechaDatoClave(null)).toBe('')
    expect(fechaDatoClave('mañana')).toBe('')
  })
})
