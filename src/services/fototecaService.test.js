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
  it('pide la fototeca propia, la de otra persona y un álbum ajeno', async () => {
    await FototecaService.mia()
    expect(api.get).toHaveBeenCalledWith('/usuarios/me/fototeca', undefined)
    await FototecaService.deUsuario('u 1')
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/u%201/fototeca', undefined)
    await FototecaService.albumDeUsuario('u1', 'a 1')
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/u1/fototeca/albumes/a%201', undefined)
    await FototecaService.albumPropio('a1')
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/me/fototeca/albumes/a1', undefined)
  })

  it('pide las salidas sugeridas con paginación', async () => {
    await FototecaService.salidas({ page: 1, size: 12 })
    expect(api.get).toHaveBeenCalledWith('/usuarios/me/fototeca/salidas?page=1&size=12', undefined)
    await FototecaService.salidas()
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/me/fototeca/salidas', undefined)
  })

  it('crea, edita y elimina albumes; ordena albumes y fotos del album; mueve una foto', async () => {
    await FototecaService.crearAlbum({ titulo: 'Cumple' })
    expect(api.post).toHaveBeenCalledWith('/usuarios/me/fototeca/albumes', { titulo: 'Cumple' }, undefined)
    await FototecaService.editarAlbum('a1', { portadaFotoId: 'f2', publicacionId: null })
    expect(api.patch).toHaveBeenCalledWith('/usuarios/me/fototeca/albumes/a1', { portadaFotoId: 'f2', publicacionId: null }, undefined)
    await FototecaService.eliminarAlbum('a1')
    expect(api.delete).toHaveBeenLastCalledWith('/usuarios/me/fototeca/albumes/a1', undefined)
    await FototecaService.eliminarAlbum('a1', { fotos: 'eliminar' })
    expect(api.delete).toHaveBeenLastCalledWith('/usuarios/me/fototeca/albumes/a1?fotos=eliminar', undefined)
    await FototecaService.eliminarAlbum('a1', { fotos: 'mover', destino: 'q 1' })
    expect(api.delete).toHaveBeenLastCalledWith('/usuarios/me/fototeca/albumes/a1?fotos=mover&destino=q%201', undefined)
    await FototecaService.ordenarAlbumes(['b', 'a'])
    expect(api.put).toHaveBeenCalledWith('/usuarios/me/fototeca/albumes/orden', { ids: ['b', 'a'] }, undefined)
    await FototecaService.ordenarFotos('a1', ['f2', 'f1'])
    expect(api.put).toHaveBeenLastCalledWith('/usuarios/me/fototeca/albumes/a1/orden', { ids: ['f2', 'f1'] }, undefined)
    await FototecaService.moverFoto('f 1', 'q1')
    expect(api.put).toHaveBeenLastCalledWith('/usuarios/me/fototeca/fotos/f%201/album', { albumId: 'q1' }, undefined)
  })

  it('sube con progreso: multipart con archivo y leyenda (solo si hay)', async () => {
    const archivo = new File(['x'], 'a.webp', { type: 'image/webp' })
    const onProgreso = vi.fn()
    const signal = new AbortController().signal
    await FototecaService.subir(archivo, 'noche', { albumId: 'a1', onProgreso, signal })
    const [ruta, form, opciones] = api.subirConProgreso.mock.calls[0]
    expect(ruta).toBe('/usuarios/me/fototeca/fotos')
    expect(form.get('archivo')).toBeInstanceOf(File)
    expect(form.get('leyenda')).toBe('noche')
    expect(form.get('albumId')).toBe('a1')
    expect(opciones).toEqual({ onProgreso, signal })

    await FototecaService.subir(archivo, '', { albumId: 'a1' })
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

  it('cambia la leyenda y borra una foto', async () => {
    await FototecaService.cambiarLeyenda('f1', 'hola')
    expect(api.patch).toHaveBeenCalledWith('/usuarios/me/fototeca/fotos/f1', { leyenda: 'hola' }, undefined)
    await FototecaService.cambiarLeyenda('f1', null)
    expect(api.patch).toHaveBeenLastCalledWith('/usuarios/me/fototeca/fotos/f1', { leyenda: null }, undefined)
    await FototecaService.borrar('f 2')
    expect(api.delete).toHaveBeenCalledWith('/usuarios/me/fototeca/fotos/f%202', undefined)
  })

  it('urlFoto quita el /api que trae el servidor y pasa por construirUrl (nunca hardcodea el host)', () => {
    expect(FototecaService.urlFoto({ url: '/api/usuarios/u1/fototeca/fotos/f1' })).toBe('/api/usuarios/u1/fototeca/fotos/f1')
    expect(FototecaService.urlFoto({ url: '/usuarios/u2/fototeca/fotos/f2' })).toBe('/api/usuarios/u2/fototeca/fotos/f2')
    // la version del servidor (?v=) rompe la caché y sobrevive
    expect(FototecaService.urlFoto({ url: '/api/usuarios/u1/fototeca/fotos/f1?v=2' })).toBe('/api/usuarios/u1/fototeca/fotos/f1?v=2')
  })
})
