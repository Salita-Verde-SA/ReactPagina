import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), delete: vi.fn(), subirConProgreso: vi.fn() },
  construirUrl: (ruta) => `/api${ruta}`,
}))

import { api } from './api'
import { BorradoresService } from './borradoresService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset().mockResolvedValue({}))
})

describe('BorradoresService', () => {
  it('lista los borradores propios', async () => {
    await BorradoresService.listar()
    expect(api.get).toHaveBeenCalledWith('/usuarios/me/fototeca/borradores', undefined)
  })

  it('crea con multipart: imagen, miniatura opcional y el estado como JSON', async () => {
    const imagen = new File(['i'], 'o.webp', { type: 'image/webp' })
    const mini = new File(['m'], 'm.webp', { type: 'image/webp' })
    await BorradoresService.crear({ imagen, miniatura: mini, estado: { v: 1, zoom: 2 } })
    const [ruta, form, opciones] = api.subirConProgreso.mock.calls[0]
    expect(ruta).toBe('/usuarios/me/fototeca/borradores')
    expect(form.get('imagen')).toBeInstanceOf(File)
    expect(form.get('miniatura')).toBeInstanceOf(File)
    expect(JSON.parse(form.get('estado'))).toEqual({ v: 1, zoom: 2 })
    expect(opciones.metodo ?? 'POST').toBe('POST')

    await BorradoresService.crear({ imagen, estado: { v: 1 } })
    expect(api.subirConProgreso.mock.calls[1][1].has('miniatura')).toBe(false)
  })

  it('actualiza con PUT solo lo que se manda', async () => {
    await BorradoresService.actualizar('b 1', { estado: { v: 1, zoom: 3 } })
    let [ruta, form, opciones] = api.subirConProgreso.mock.calls[0]
    expect(ruta).toBe('/usuarios/me/fototeca/borradores/b%201')
    expect(opciones.metodo).toBe('PUT')
    expect(form.has('imagen')).toBe(false)
    expect(form.has('miniatura')).toBe(false)
    expect(JSON.parse(form.get('estado'))).toEqual({ v: 1, zoom: 3 })

    const imagen = new File(['i'], 'o.webp', { type: 'image/webp' })
    await BorradoresService.actualizar('b1', { imagen, miniatura: imagen })
    ;[, form] = api.subirConProgreso.mock.calls[1]
    expect(form.has('imagen')).toBe(true)
    expect(form.has('estado')).toBe(false)
  })

  it('borra por id', async () => {
    await BorradoresService.borrar('b1')
    expect(api.delete).toHaveBeenCalledWith('/usuarios/me/fototeca/borradores/b1', undefined)
  })

  it('las urls del servidor pasan por construirUrl y conservan ?v=', () => {
    expect(BorradoresService.urlImagen({ imagen: '/api/usuarios/me/fototeca/borradores/b1/imagen?v=9' })).toBe('/api/usuarios/me/fototeca/borradores/b1/imagen?v=9')
    expect(BorradoresService.urlMiniatura({ miniatura: '/api/usuarios/me/fototeca/borradores/b1/miniatura?v=9' })).toBe('/api/usuarios/me/fototeca/borradores/b1/miniatura?v=9')
    expect(BorradoresService.urlMiniatura({ miniatura: null, imagen: '/api/x/imagen?v=1' })).toBe('/api/x/imagen?v=1')
  })
})
