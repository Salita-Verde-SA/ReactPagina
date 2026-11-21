import { describe, expect, it } from 'vitest'
import { tiempoRelativo } from './tiempoRelativo'

const AHORA = new Date('2026-11-21T12:00:00Z')
const hace = (ms) => new Date(AHORA.getTime() - ms).toISOString()
const MIN = 60 * 1000
const HORA = 60 * MIN
const DIA = 24 * HORA

describe('tiempoRelativo', () => {
  it.each([
    [10 * 1000, 'ahora'],
    [59 * 1000, 'ahora'],
    [MIN, 'hace 1 min'],
    [5 * MIN, 'hace 5 min'],
    [59 * MIN, 'hace 59 min'],
    [HORA, 'hace 1 h'],
    [23 * HORA, 'hace 23 h'],
    [DIA, 'hace 1 d'],
    [6 * DIA, 'hace 6 d'],
  ])('hace %d ms -> %s', (ms, esperado) => {
    expect(tiempoRelativo(hace(ms), AHORA)).toBe(esperado)
  })

  it('pasada una semana muestra la fecha corta', () => {
    expect(tiempoRelativo(hace(10 * DIA), AHORA)).toMatch(/^\d{1,2} \w{3}/)
  })

  it('una fecha futura (reloj desfasado) se trata como ahora', () => {
    expect(tiempoRelativo(new Date(AHORA.getTime() + 5 * MIN).toISOString(), AHORA)).toBe('ahora')
  })

  it('un valor inválido devuelve cadena vacía', () => {
    expect(tiempoRelativo('nada', AHORA)).toBe('')
    expect(tiempoRelativo(undefined, AHORA)).toBe('')
  })
})
