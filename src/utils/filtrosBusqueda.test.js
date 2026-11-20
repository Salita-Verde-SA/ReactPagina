import { describe, it, expect } from 'vitest'
import { filtrosDesdeParams, paramsDesdeFiltros } from './filtrosBusqueda'

describe('filtrosDesdeParams', () => {
  it('lee todos los filtros de la URL y convierte page a número', () => {
    const params = new URLSearchParams('q=rock&tipoLugar=BAR&genero=rock&localidad=MAIPU&desde=2026-12-01&hasta=2026-12-31&precioMax=5000&orden=likes&page=2')
    expect(filtrosDesdeParams(params)).toEqual({
      q: 'rock', tipoLugar: 'BAR', genero: 'rock', localidad: 'MAIPU',
      desde: '2026-12-01', hasta: '2026-12-31', precioMax: '5000', orden: 'likes', page: 2,
    })
  })

  it('omite vacíos, espacios y parámetros desconocidos', () => {
    const params = new URLSearchParams('q=%20%20&tipoLugar=&foo=bar&orden=likes')
    expect(filtrosDesdeParams(params)).toEqual({ orden: 'likes' })
  })

  it('page inválida o negativa se ignora', () => {
    expect(filtrosDesdeParams(new URLSearchParams('page=abc'))).toEqual({})
    expect(filtrosDesdeParams(new URLSearchParams('page=-1'))).toEqual({})
    expect(filtrosDesdeParams(new URLSearchParams('page=0'))).toEqual({ page: 0 })
  })
})

describe('paramsDesdeFiltros', () => {
  it('serializa omitiendo vacíos', () => {
    const params = paramsDesdeFiltros({ q: 'techno', genero: '', tipoLugar: undefined, localidad: null, page: 1 })
    expect(params.toString()).toBe('q=techno&page=1')
  })

  it('no serializa page 0', () => {
    expect(paramsDesdeFiltros({ q: 'a', page: 0 }).toString()).toBe('q=a')
  })

  it('ida y vuelta devuelve los filtros sin vacíos', () => {
    const f = { q: 'noche', tipoLugar: 'BOLICHE', genero: 'techno', localidad: 'CAPITAL', precioMax: '10000', orden: 'recientes', page: 3, desde: '' }
    const { desde, ...esperado } = f
    expect(desde).toBe('')
    expect(filtrosDesdeParams(paramsDesdeFiltros(f))).toEqual(esperado)
  })
})
