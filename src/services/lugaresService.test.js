import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

import { api } from './api'
import {
  obtenerLugar,
  proximosEventosDeLugar,
  misLugares,
  crearLugar,
  actualizarLugar,
} from './lugaresService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset())
})

describe('lugaresService', () => {
  it('obtenerLugar pide /lugares/{id}', async () => {
    api.get.mockResolvedValue({ id: 'l1' })
    expect(await obtenerLugar('l1')).toEqual({ id: 'l1' })
    expect(api.get).toHaveBeenCalledWith('/lugares/l1', undefined)
  })

  it('proximosEventosDeLugar pide la página indicada (0 por defecto)', async () => {
    api.get.mockResolvedValue({ contenido: [] })
    await proximosEventosDeLugar('l1', 2)
    expect(api.get).toHaveBeenCalledWith('/lugares/l1/publicaciones?page=2', undefined)
    await proximosEventosDeLugar('l1')
    expect(api.get).toHaveBeenLastCalledWith('/lugares/l1/publicaciones?page=0', undefined)
  })

  it('misLugares devuelve el array de /lugares/mios', async () => {
    api.get.mockResolvedValue([{ id: 'a' }])
    expect(await misLugares()).toEqual([{ id: 'a' }])
    expect(api.get).toHaveBeenCalledWith('/lugares/mios', undefined)
  })

  it('crearLugar y actualizarLugar envían el cuerpo', async () => {
    api.post.mockResolvedValue({})
    api.put.mockResolvedValue({})
    await crearLugar({ nombre: 'N' })
    await actualizarLugar('l1', { nombre: 'M' })
    expect(api.post).toHaveBeenCalledWith('/lugares', { nombre: 'N' })
    expect(api.put).toHaveBeenCalledWith('/lugares/l1', { nombre: 'M' })
  })
})
