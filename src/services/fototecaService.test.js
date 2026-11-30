import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn(), subirConProgreso: vi.fn() },
  construirUrl: (ruta) => `/api${ruta}`,
}))

import { api } from './api'
import { FototecaService } from './fototecaService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset().mockResolvedValue({}))
})

describe('FototecaService', () => {
  it('pide la fototeca propia y la de otra persona con paginación', async () => {
    await FototecaService.mia()
    expect(api.get).toHaveBeenCalledWith('/usuarios/me/fototeca', undefined)
    await FototecaService.deUsuario('u 1', { page: 1, size: 30 })
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/u%201/fototeca?page=1&size=30', undefined)
    await FototecaService.deUsuario('u1')
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/u1/fototeca', undefined)
  })

  it('sube con progreso: multipart con archivo y leyenda (solo si hay)', async () => {
    const archivo = new File(['x'], 'a.webp', { type: 'image/webp' })
    const onProgreso = vi.fn()
    const signal = new AbortController().signal
    await FototecaService.subir(archivo, 'noche', { onProgreso, signal })
    const [ruta, form, opciones] = api.subirConProgreso.mock.calls[0]
    expect(ruta).toBe('/usuarios/me/fototeca/fotos')
    expect(form.get('archivo')).toBeInstanceOf(File)
    expect(form.get('leyenda')).toBe('noche')
    expect(opciones).toEqual({ onProgreso, signal })

    await FototecaService.subir(archivo, '')
    expect(api.subirConProgreso.mock.calls[1][1].has('leyenda')).toBe(false)
  })

  it('reemplaza la imagen de una foto con PUT multipart y sin leyenda', async () => {
    const archivo = new File(['x'], 'nueva.webp', { type: 'image/webp' })
    const onProgreso = vi.fn()
    await FototecaService.reemplazarImagen('f 1', archivo, { onProgreso })
    const [ruta, form, opciones] = api.subirConProgreso.mock.calls[0]
    expect(ruta).toBe('/usuarios/me/fototeca/fotos/f%201/imagen')
    expect(form.get('archivo')).toBeInstanceOf(File)
    expect(form.has('leyenda')).toBe(false)
    expect(opciones).toEqual({ onProgreso, signal: undefined, metodo: 'PUT' })
  })

  it('titula un álbum por índice', async () => {
    await FototecaService.titularAlbum(1, 'Verano')
    expect(api.patch).toHaveBeenCalledWith('/usuarios/me/fototeca/albumes/1', { titulo: 'Verano' }, undefined)
  })

  it('cambia la leyenda, borra y guarda el orden completo', async () => {
    await FototecaService.cambiarLeyenda('f1', 'hola')
    expect(api.patch).toHaveBeenCalledWith('/usuarios/me/fototeca/fotos/f1', { leyenda: 'hola' }, undefined)
    await FototecaService.cambiarLeyenda('f1', null)
    expect(api.patch).toHaveBeenLastCalledWith('/usuarios/me/fototeca/fotos/f1', { leyenda: null }, undefined)
    await FototecaService.borrar('f 2')
    expect(api.delete).toHaveBeenCalledWith('/usuarios/me/fototeca/fotos/f%202', undefined)
    await FototecaService.guardarOrden(['b', 'a'])
    expect(api.put).toHaveBeenCalledWith('/usuarios/me/fototeca/orden', { ids: ['b', 'a'] }, undefined)
  })

  it('urlFoto quita el /api que trae el servidor y pasa por construirUrl (nunca hardcodea el host)', () => {
    expect(FototecaService.urlFoto({ url: '/api/usuarios/u1/fototeca/fotos/f1' })).toBe('/api/usuarios/u1/fototeca/fotos/f1')
    expect(FototecaService.urlFoto({ url: '/usuarios/u2/fototeca/fotos/f2' })).toBe('/api/usuarios/u2/fototeca/fotos/f2')
    // la version del servidor (?v=) rompe la caché y sobrevive
    expect(FototecaService.urlFoto({ url: '/api/usuarios/u1/fototeca/fotos/f1?v=2' })).toBe('/api/usuarios/u1/fototeca/fotos/f1?v=2')
  })
})
