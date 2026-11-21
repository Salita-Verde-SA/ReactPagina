import { describe, it, expect } from 'vitest'
import { rangoHoy, rangoFinde, nombreRangoActivo, contarFiltrosActivos } from './fechasFiltro'

// Instantes con offset explícito de Argentina (UTC-3): la lógica no depende de la zona del dispositivo.
const ar = (iso) => new Date(`${iso}-03:00`)

describe('rangoHoy', () => {
  it('usa la fecha de Argentina', () => {
    expect(rangoHoy(ar('2026-11-20T12:00:00'))).toEqual({ desde: '2026-11-20', hasta: '2026-11-20' })
  })
  it('a las 23:30 de Argentina sigue siendo ese día aunque en UTC ya sea el siguiente', () => {
    expect(rangoHoy(ar('2026-11-20T23:30:00'))).toEqual({ desde: '2026-11-20', hasta: '2026-11-20' })
  })
})

describe('rangoFinde (viernes a domingo)', () => {
  it('lunes a jueves: el fin de semana que viene', () => {
    expect(rangoFinde(ar('2026-11-23T10:00:00'))).toEqual({ desde: '2026-11-27', hasta: '2026-11-29' }) // lunes
    expect(rangoFinde(ar('2026-11-26T22:00:00'))).toEqual({ desde: '2026-11-27', hasta: '2026-11-29' }) // jueves
  })
  it('viernes (antes o después de las 18): ese mismo fin de semana', () => {
    expect(rangoFinde(ar('2026-11-20T09:00:00'))).toEqual({ desde: '2026-11-20', hasta: '2026-11-22' })
    expect(rangoFinde(ar('2026-11-20T19:00:00'))).toEqual({ desde: '2026-11-20', hasta: '2026-11-22' })
  })
  it('sábado y domingo: el fin de semana en curso', () => {
    expect(rangoFinde(ar('2026-11-21T15:00:00'))).toEqual({ desde: '2026-11-20', hasta: '2026-11-22' })
    expect(rangoFinde(ar('2026-11-22T23:59:00'))).toEqual({ desde: '2026-11-20', hasta: '2026-11-22' })
  })
  it('cruza el fin de mes y de año', () => {
    expect(rangoFinde(ar('2026-12-29T10:00:00'))).toEqual({ desde: '2027-01-01', hasta: '2027-01-03' })
  })
})

describe('nombreRangoActivo', () => {
  const ahora = ar('2026-11-23T10:00:00')
  it('reconoce hoy y este finde', () => {
    expect(nombreRangoActivo({ desde: '2026-11-23', hasta: '2026-11-23' }, ahora)).toBe('hoy')
    expect(nombreRangoActivo({ desde: '2026-11-27', hasta: '2026-11-29' }, ahora)).toBe('finde')
  })
  it('otro rango o ninguno devuelve null', () => {
    expect(nombreRangoActivo({ desde: '2026-12-01', hasta: '2026-12-02' }, ahora)).toBeNull()
    expect(nombreRangoActivo({}, ahora)).toBeNull()
  })
})

describe('contarFiltrosActivos', () => {
  it('cuenta tipo, género, rango de fechas (como uno), precio y localidad', () => {
    expect(contarFiltrosActivos({})).toBe(0)
    expect(contarFiltrosActivos({ tipoLugar: 'BAR', genero: 'techno' })).toBe(2)
    expect(contarFiltrosActivos({ desde: '2026-11-23', hasta: '2026-11-23' })).toBe(1)
    expect(contarFiltrosActivos({ desde: '2026-11-23' })).toBe(1)
    expect(contarFiltrosActivos({ tipoLugar: 'BAR', desde: 'a', precioMax: '5000', localidad: 'MAIPU' })).toBe(4)
  })
})
