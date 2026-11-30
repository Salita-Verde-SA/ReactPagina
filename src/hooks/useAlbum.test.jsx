import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'

vi.mock('../services/fototecaService', () => ({
  FototecaService: { albumPropio: vi.fn(), albumDeUsuario: vi.fn() },
}))

import { FototecaService } from '../services/fototecaService'
import { useAlbum } from './useAlbum'

const foto = (id) => ({ id, url: `/api/usuarios/u1/fototeca/fotos/${id}`, ancho: 4, alto: 5, leyenda: null })
const album = (fotos) => ({ id: 'a1', titulo: 'Noche', cantidad: fotos.length, fotos })

beforeEach(() => {
  Object.values(FototecaService).forEach((fn) => fn.mockReset())
})

describe('useAlbum', () => {
  it('propio: pide el álbum propio con sus fotos', async () => {
    FototecaService.albumPropio.mockResolvedValue(album([foto('f1'), foto('f2')]))
    const { result } = renderHook(() => useAlbum('u1', 'a1', { propio: true }))
    expect(result.current.cargando).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(FototecaService.albumPropio).toHaveBeenCalledWith('a1')
    expect(result.current.album.fotos.map((f) => f.id)).toEqual(['f1', 'f2'])
  })

  it('ajeno: pide el álbum de la persona; 404 y 403 son estados, no errores', async () => {
    FototecaService.albumDeUsuario.mockRejectedValueOnce(Object.assign(new Error('no'), { status: 404 }))
    const a = renderHook(() => useAlbum('u9', 'a1', { propio: false }))
    await waitFor(() => expect(a.result.current.cargando).toBe(false))
    expect(FototecaService.albumDeUsuario).toHaveBeenCalledWith('u9', 'a1')
    expect(a.result.current.estado).toBe('noEncontrado')
    expect(a.result.current.error).toBeNull()
    expect(a.result.current.album).toBeNull()

    FototecaService.albumDeUsuario.mockRejectedValueOnce(Object.assign(new Error('no'), { status: 403 }))
    const b = renderHook(() => useAlbum('u9', 'a2', { propio: false }))
    await waitFor(() => expect(b.result.current.cargando).toBe(false))
    expect(b.result.current.estado).toBe('prohibido')
  })

  it('recargar vuelve a pedir sin esqueleto y parchar cambia el álbum al instante', async () => {
    FototecaService.albumPropio.mockResolvedValueOnce(album([foto('f1'), foto('f2')]))
    const { result } = renderHook(() => useAlbum('u1', 'a1', { propio: true }))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    act(() => result.current.parchar((a) => ({ ...a, fotos: a.fotos.filter((f) => f.id !== 'f1') })))
    expect(result.current.album.fotos.map((f) => f.id)).toEqual(['f2'])
    FototecaService.albumPropio.mockResolvedValueOnce(album([foto('f2'), foto('f3')]))
    await act(async () => {
      await result.current.recargar()
    })
    expect(result.current.cargando).toBe(false)
    expect(result.current.album.fotos.map((f) => f.id)).toEqual(['f2', 'f3'])
  })

  it('sin álbum no consulta', () => {
    renderHook(() => useAlbum('u1', null, { propio: true }))
    expect(FototecaService.albumPropio).not.toHaveBeenCalled()
  })
})
