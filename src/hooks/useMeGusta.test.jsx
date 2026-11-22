import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../services/asistenciaService', () => ({
  AsistenciaService: { meGusta: vi.fn(), darMeGusta: vi.fn(), quitarMeGusta: vi.fn() },
}))

import { AsistenciaService } from '../services/asistenciaService'
import { useMeGusta } from './useMeGusta'

beforeEach(() => {
  Object.values(AsistenciaService).forEach((fn) => fn.mockReset())
  AsistenciaService.meGusta.mockResolvedValue({ meGusta: false, likes: 5 })
})

describe('useMeGusta', () => {
  it('muestra los likes iniciales y sin sesión no consulta', () => {
    const { result } = renderHook(() => useMeGusta('e1', { activo: false, likesIniciales: 7 }))
    expect(result.current).toMatchObject({ meGusta: false, likes: 7 })
    expect(AsistenciaService.meGusta).not.toHaveBeenCalled()
  })

  it('con sesión carga si ya le diste me gusta', async () => {
    AsistenciaService.meGusta.mockResolvedValue({ meGusta: true, likes: 9 })
    const { result } = renderHook(() => useMeGusta('e1', { activo: true, likesIniciales: 7 }))
    await waitFor(() => expect(result.current.meGusta).toBe(true))
    expect(result.current.likes).toBe(9)
  })

  it('dar me gusta es optimista (+1) y adopta el conteo del servidor', async () => {
    let resolver
    AsistenciaService.darMeGusta.mockReturnValue(new Promise((r) => { resolver = r }))
    const { result } = renderHook(() => useMeGusta('e1', { activo: true, likesIniciales: 5 }))
    await waitFor(() => expect(result.current.listo).toBe(true))

    act(() => { result.current.alternar() })
    expect(result.current).toMatchObject({ meGusta: true, likes: 6 })
    await act(async () => { resolver({ meGusta: true, likes: 8 }) })
    expect(result.current.likes).toBe(8)
  })

  it('quitar resta uno y ante un error vuelve atrás', async () => {
    AsistenciaService.meGusta.mockResolvedValue({ meGusta: true, likes: 5 })
    AsistenciaService.quitarMeGusta.mockRejectedValue(new Error('x'))
    const onError = vi.fn()
    const { result } = renderHook(() => useMeGusta('e1', { activo: true, onError }))
    await waitFor(() => expect(result.current.meGusta).toBe(true))

    await act(async () => { await result.current.alternar() })
    expect(result.current).toMatchObject({ meGusta: true, likes: 5 })
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'quitar')
  })

  it('el conteo optimista nunca baja de cero', async () => {
    AsistenciaService.meGusta.mockResolvedValue({ meGusta: true, likes: 0 })
    AsistenciaService.quitarMeGusta.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useMeGusta('e1', { activo: true }))
    await waitFor(() => expect(result.current.meGusta).toBe(true))
    act(() => { result.current.alternar() })
    expect(result.current.likes).toBe(0)
  })
})
