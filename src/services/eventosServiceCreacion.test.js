import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn(), subirConProgreso: vi.fn() },
}))

import { api } from './api'
import {
  crearBorrador,
  eliminarFotoEvento,
  guardarBorrador,
  ordenarFotosEvento,
  publicarBorrador,
  subirFotoEvento,
} from './eventosService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset())
})

describe('eventosService: borradores y fotos', () => {
  it('crearBorrador envía el lugar', async () => {
    api.post.mockResolvedValue({ id: 'b1' })
    expect(await crearBorrador('l1')).toEqual({ id: 'b1' })
    expect(api.post).toHaveBeenCalledWith('/publicaciones/borradores', { lugarId: 'l1' })
  })

  it('guardarBorrador hace PATCH parcial y codifica el id', async () => {
    await guardarBorrador('a/b', { titulo: 'x' })
    expect(api.patch).toHaveBeenCalledWith('/publicaciones/a%2Fb/borrador', { titulo: 'x' })
  })

  it('publicarBorrador hace POST sin cuerpo', async () => {
    await publicarBorrador('b1')
    expect(api.post).toHaveBeenCalledWith('/publicaciones/b1/publicar')
  })

  it('subirFotoEvento sube el archivo con progreso y señal', async () => {
    const archivo = new File(['x'], 'a.webp', { type: 'image/webp' })
    const onProgreso = vi.fn()
    const signal = new AbortController().signal
    api.subirConProgreso.mockResolvedValue({ id: 'b1' })
    await subirFotoEvento('b1', archivo, { onProgreso, signal })
    const [ruta, formulario, opciones] = api.subirConProgreso.mock.calls[0]
    expect(ruta).toBe('/publicaciones/b1/imagenes')
    expect(formulario.get('archivo')).toBe(archivo)
    expect(opciones).toEqual({ onProgreso, signal })
  })

  it('ordenar manda la lista completa y eliminar codifica el nombre', async () => {
    await ordenarFotosEvento('b1', ['b.jpg', 'a.jpg'])
    expect(api.put).toHaveBeenCalledWith('/publicaciones/b1/imagenes/orden', { imagenes: ['b.jpg', 'a.jpg'] })
    await eliminarFotoEvento('b1', 'a b.jpg')
    expect(api.delete).toHaveBeenCalledWith('/publicaciones/b1/imagenes/a%20b.jpg')
  })
})
