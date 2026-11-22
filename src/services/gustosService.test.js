import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import { api } from './api'
import { GustosService, listarRecomendaciones } from './gustosService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset().mockResolvedValue({}))
})

describe('GustosService', () => {
  it('lee y guarda los gustos propios en /usuarios/me/preferencias', async () => {
    await GustosService.obtener()
    expect(api.get).toHaveBeenCalledWith('/usuarios/me/preferencias', undefined)
    const datos = { generos: ['techno'], tiposLugar: [], localidades: [], precioMax: null, dias: ['VIERNES'] }
    await GustosService.guardar(datos)
    expect(api.put).toHaveBeenCalledWith('/usuarios/me/preferencias', datos, undefined)
  })
})

describe('listarRecomendaciones', () => {
  it('pide /recomendaciones con la paginación y omite lo vacío', async () => {
    await listarRecomendaciones({ page: 0, size: 10 })
    expect(api.get).toHaveBeenCalledWith('/recomendaciones?page=0&size=10', undefined)
    await listarRecomendaciones()
    expect(api.get).toHaveBeenLastCalledWith('/recomendaciones', undefined)
  })
})
