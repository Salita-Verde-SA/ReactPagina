import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  construirUrl: (ruta) => `/api${ruta}`,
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
  subirVideoLugar,
  borrarVideoLugar,
  amigosEnLugar,
  urlVideoLugar,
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

describe('lugaresService: video y amigos', () => {
  it('subirVideoLugar manda archivo y duración como multipart', async () => {
    api.post.mockResolvedValue({ id: 'l1' })
    const archivo = new File(['x'], 'v.mp4', { type: 'video/mp4' })
    await subirVideoLugar('l1', archivo, 12.4)
    const [ruta, cuerpo] = api.post.mock.calls[0]
    expect(ruta).toBe('/lugares/l1/video')
    expect(cuerpo).toBeInstanceOf(FormData)
    expect(cuerpo.get('archivo')).toBe(archivo)
    expect(cuerpo.get('duracion')).toBe('12.4')
  })

  it('borrarVideoLugar llama DELETE /lugares/{id}/video', async () => {
    api.delete.mockResolvedValue(null)
    await borrarVideoLugar('l/1')
    expect(api.delete).toHaveBeenCalledWith('/lugares/l%2F1/video')
  })

  it('amigosEnLugar pide /lugares/{id}/amigos', async () => {
    api.get.mockResolvedValue({ van: 1, fueron: 3 })
    expect(await amigosEnLugar('l1')).toEqual({ van: 1, fueron: 3 })
    expect(api.get).toHaveBeenCalledWith('/lugares/l1/amigos', undefined)
  })

  it('urlVideoLugar usa la base de la API y la versión; null sin video', () => {
    expect(urlVideoLugar({ id: 'l1', video: { version: 'abc123def456' } })).toMatch(/\/api\/lugares\/l1\/video\?v=abc123def456$/)
    expect(urlVideoLugar({ id: 'l1', video: null })).toBeNull()
    expect(urlVideoLugar({ id: 'l1' })).toBeNull()
    expect(urlVideoLugar(null)).toBeNull()
  })
})
