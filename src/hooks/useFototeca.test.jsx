import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'

vi.mock('../services/fototecaService', () => ({
  FototecaService: { mia: vi.fn(), deUsuario: vi.fn() },
}))

import { FototecaService } from '../services/fototecaService'
import { useFototeca } from './useFototeca'

const album = (id, extra = {}) => ({ id, titulo: `Álbum ${id}`, salida: null, fecha: '2026-11-20', cantidad: 2, portada: null, primeras: [], ...extra })

beforeEach(() => {
  Object.values(FototecaService).forEach((fn) => fn.mockReset())
})

describe('useFototeca', () => {
  it('propia: pide /me/fototeca y expone título, cantidad, topes y álbumes', async () => {
    FototecaService.mia.mockResolvedValue({
      titulo: 'Mis fotitos', cantidad: 2, maximo: 200, maximoPorAlbum: 30, maximoAlbumes: 50, albumes: [album('a'), album('b')],
    })
    const { result } = renderHook(() => useFototeca('u1', { propia: true }))
    expect(result.current.cargando).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(FototecaService.deUsuario).not.toHaveBeenCalled()
    expect(result.current.titulo).toBe('Mis fotitos')
    expect(result.current.cantidad).toBe(2)
    expect(result.current.maximo).toBe(200)
    expect(result.current.maximoPorAlbum).toBe(30)
    expect(result.current.maximoAlbumes).toBe(50)
    expect(result.current.albumes.map((a) => a.id)).toEqual(['a', 'b'])
  })

  it('ajena: pide los álbumes visibles de la persona y los topes por defecto', async () => {
    FototecaService.deUsuario.mockResolvedValue({ titulo: 'Fototeca', albumes: [album('x')] })
    const { result } = renderHook(() => useFototeca('u9', { propia: false }))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(FototecaService.deUsuario).toHaveBeenCalledWith('u9')
    expect(FototecaService.mia).not.toHaveBeenCalled()
    expect(result.current.albumes.map((a) => a.id)).toEqual(['x'])
    expect(result.current.maximo).toBe(200)
  })

  it('403 es estado "prohibido" y 404 "noEncontrado", sin tratarlo como error', async () => {
    FototecaService.deUsuario.mockRejectedValueOnce(Object.assign(new Error('no'), { status: 403 }))
    const a = renderHook(() => useFototeca('u9', { propia: false }))
    await waitFor(() => expect(a.result.current.cargando).toBe(false))
    expect(a.result.current.estado).toBe('prohibido')
    expect(a.result.current.error).toBeNull()
    expect(a.result.current.albumes).toEqual([])

    FototecaService.deUsuario.mockRejectedValueOnce(Object.assign(new Error('no'), { status: 404 }))
    const b = renderHook(() => useFototeca('u8', { propia: false }))
    await waitFor(() => expect(b.result.current.cargando).toBe(false))
    expect(b.result.current.estado).toBe('noEncontrado')
  })

  it('otros errores quedan en `error`', async () => {
    FototecaService.mia.mockRejectedValue(Object.assign(new Error('boom'), { status: 500 }))
    const { result } = renderHook(() => useFototeca('u1', { propia: true }))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.error?.status).toBe(500)
    expect(result.current.estado).toBe('error')
  })

  it('recargar vuelve a pedir sin pasar por el esqueleto', async () => {
    FototecaService.mia.mockResolvedValueOnce({ titulo: 'F', cantidad: 1, albumes: [album('a')] })
    const { result } = renderHook(() => useFototeca('u1', { propia: true }))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    FototecaService.mia.mockResolvedValueOnce({ titulo: 'F', cantidad: 2, albumes: [album('a'), album('b')] })
    await act(async () => {
      await result.current.recargar()
    })
    expect(result.current.cargando).toBe(false)
    expect(result.current.albumes).toHaveLength(2)
  })

  it('con activo en false no consulta nada y usa los álbumes iniciales', async () => {
    const { result } = renderHook(() => useFototeca('u1', { propia: false, activo: false, iniciales: [album('z')] }))
    expect(result.current.cargando).toBe(false)
    expect(result.current.albumes.map((a) => a.id)).toEqual(['z'])
    expect(FototecaService.deUsuario).not.toHaveBeenCalled()
  })

  it('con álbumes iniciales los muestra mientras carga la lista completa', async () => {
    let resolver
    FototecaService.deUsuario.mockReturnValue(new Promise((r) => { resolver = r }))
    const { result } = renderHook(() => useFototeca('u9', { propia: false, iniciales: [album('i1')] }))
    expect(result.current.albumes.map((a) => a.id)).toEqual(['i1'])
    expect(result.current.cargando).toBe(false)
    await act(async () => resolver({ titulo: 'F', albumes: [album('i1'), album('i2')] }))
    expect(result.current.albumes).toHaveLength(2)
  })
})
