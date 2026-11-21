import { describe, it, expect } from 'vitest'
import { fechaCorta } from './fechasUi'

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
