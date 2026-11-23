import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../services/lugaresService', () => ({
  relacionLugar: vi.fn(),
  seguirLugar: vi.fn(),
  dejarDeSeguirLugar: vi.fn(),
}))

import { relacionLugar, seguirLugar, dejarDeSeguirLugar } from '../services/lugaresService'
import { useSeguirLugar } from './useSeguirLugar'

beforeEach(() => {
  ;[relacionLugar, seguirLugar, dejarDeSeguirLugar].forEach((fn) => fn.mockReset())
  relacionLugar.mockResolvedValue({ siguiendo: false, seguidores: 5 })
})

describe('useSeguirLugar', () => {
  it('sin sesión muestra el conteo inicial y no consulta', () => {
    const { result } = renderHook(() => useSeguirLugar('L1', { activo: false, seguidoresIniciales: 7 }))
    expect(result.current).toMatchObject({ siguiendo: false, seguidores: 7 })
    expect(relacionLugar).not.toHaveBeenCalled()
  })

  it('con sesión carga si ya lo sigue', async () => {
    relacionLugar.mockResolvedValue({ siguiendo: true, seguidores: 9 })
    const { result } = renderHook(() => useSeguirLugar('L1', { activo: true, seguidoresIniciales: 7 }))
    await waitFor(() => expect(result.current.siguiendo).toBe(true))
    expect(result.current.seguidores).toBe(9)
  })

  it('seguir es optimista (+1) y adopta el conteo del servidor', async () => {
    let resolver
    seguirLugar.mockReturnValue(
      new Promise((r) => {
        resolver = r
      })
    )
    const { result } = renderHook(() => useSeguirLugar('L1', { activo: true, seguidoresIniciales: 5 }))
    await waitFor(() => expect(result.current.listo).toBe(true))
    act(() => {
      result.current.alternar()
    })
    expect(result.current).toMatchObject({ siguiendo: true, seguidores: 6 })
    await act(async () => {
      resolver({ siguiendo: true, seguidores: 8 })
    })
    expect(result.current.seguidores).toBe(8)
  })

  it('dejar de seguir ante un error revierte y avisa con la acción', async () => {
    relacionLugar.mockResolvedValue({ siguiendo: true, seguidores: 3 })
    dejarDeSeguirLugar.mockRejectedValue(new Error('x'))
    const onError = vi.fn()
    const { result } = renderHook(() => useSeguirLugar('L1', { activo: true, onError }))
    await waitFor(() => expect(result.current.siguiendo).toBe(true))
    await act(async () => {
      await result.current.alternar()
    })
    expect(result.current).toMatchObject({ siguiendo: true, seguidores: 3 })
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'dejar')
  })

  it('el contador nunca baja de cero al dejar de seguir', async () => {
    relacionLugar.mockResolvedValue({ siguiendo: true, seguidores: 0 })
    dejarDeSeguirLugar.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useSeguirLugar('L1', { activo: true }))
    await waitFor(() => expect(result.current.siguiendo).toBe(true))
    act(() => {
      result.current.alternar()
    })
    expect(result.current).toMatchObject({ siguiendo: false, seguidores: 0 })
  })

  it('ignora un segundo toque mientras hay uno en vuelo', async () => {
    seguirLugar.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useSeguirLugar('L1', { activo: true }))
    await waitFor(() => expect(result.current.listo).toBe(true))
    act(() => {
      result.current.alternar()
    })
    act(() => {
      result.current.alternar()
    })
    expect(seguirLugar).toHaveBeenCalledTimes(1)
  })
})
