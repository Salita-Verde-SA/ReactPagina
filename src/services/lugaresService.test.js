import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn() },
}))

import { api } from './api'
import {
  obtenerLugar,
  listarLugares,
  proximosEventosDeLugar,
  misLugares,
  crearLugar,
  actualizarLugar,
  subirComprobanteLugar,
  lugaresPendientes,
  verificarLugar,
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

  it('subirComprobanteLugar envía el archivo como multipart en el campo archivo', async () => {
    api.post.mockResolvedValue({})
    const archivo = new File(['x'], 'boleta.pdf', { type: 'application/pdf' })
    await subirComprobanteLugar('l1', archivo)
    const [ruta, cuerpo] = api.post.mock.calls[0]
    expect(ruta).toBe('/lugares/l1/comprobante-domicilio')
    expect(cuerpo).toBeInstanceOf(FormData)
    expect(cuerpo.get('archivo')).toBe(archivo)
  })

  it('lugaresPendientes pide la página indicada de /lugares/pendientes', async () => {
    api.get.mockResolvedValue({ contenido: [] })
    await lugaresPendientes(1)
    expect(api.get).toHaveBeenCalledWith('/lugares/pendientes?page=1', undefined)
    await lugaresPendientes()
    expect(api.get).toHaveBeenLastCalledWith('/lugares/pendientes?page=0', undefined)
  })

  it('verificarLugar hace PATCH /lugares/{id}/verificar', async () => {
    api.patch.mockResolvedValue({ id: 'l1', verificado: true })
    expect(await verificarLugar('l1')).toEqual({ id: 'l1', verificado: true })
    expect(api.patch).toHaveBeenCalledWith('/lugares/l1/verificar')
  })

  it('listarLugares pide /lugares con el tamaño indicado y omite vacíos', async () => {
    api.get.mockResolvedValue({ contenido: [] })
    await listarLugares({ size: 12 })
    expect(api.get).toHaveBeenCalledWith('/lugares?size=12', undefined)
    await listarLugares()
    expect(api.get).toHaveBeenLastCalledWith('/lugares', undefined)
  })
})
