import { describe, it, expect, vi, afterEach } from 'vitest'
import { chipsDeFiltros } from './chipsFiltros'

const localidades = [{ id: 'MAIPU', nombre: 'Maipú' }]

afterEach(() => vi.useRealTimers())

describe('chipsDeFiltros', () => {
  it('sin filtros no hay chips', () => {
    expect(chipsDeFiltros({}, localidades)).toEqual([])
    expect(chipsDeFiltros(undefined)).toEqual([])
  })

  it('tipo de lugar con su rótulo; quitarlo también quita el género', () => {
    const [chip] = chipsDeFiltros({ tipoLugar: 'BAR' })
    expect(chip).toEqual({ clave: 'tipoLugar', etiqueta: 'Bares', quitar: ['tipoLugar', 'genero'] })
  })

  it('género, precio y localidad', () => {
    const chips = chipsDeFiltros({ genero: 'techno', precioMax: '5000', localidad: 'MAIPU' }, localidades)
    expect(chips.map((c) => c.etiqueta)).toEqual(['Techno', 'Hasta $5000', 'Maipú'])
    expect(chipsDeFiltros({ localidad: 'TODAS' })[0].etiqueta).toBe('Todas las localidades')
  })

  it('"Hoy" y "Este finde" se reconocen por el rango', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-23T15:00:00-03:00'))
    expect(chipsDeFiltros({ desde: '2026-11-23', hasta: '2026-11-23' })[0].etiqueta).toBe('Hoy')
    expect(chipsDeFiltros({ desde: '2026-11-27', hasta: '2026-11-29' })[0].etiqueta).toBe('Este finde')
  })

  it('rangos libres y abiertos; un solo chip quita ambas fechas', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-23T15:00:00-03:00'))
    const [rango] = chipsDeFiltros({ desde: '2026-12-01', hasta: '2026-12-05' })
    expect(rango).toMatchObject({ etiqueta: '01/12 – 05/12', quitar: ['desde', 'hasta'] })
    expect(chipsDeFiltros({ desde: '2026-12-01' })[0].etiqueta).toBe('Desde 01/12')
    expect(chipsDeFiltros({ hasta: '2026-12-05' })[0].etiqueta).toBe('Hasta 05/12')
  })
})
