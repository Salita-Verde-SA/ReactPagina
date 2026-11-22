import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../services/asistenciaService', () => ({
  AsistenciaService: { mia: vi.fn(), marcar: vi.fn(), quitar: vi.fn(), ocultar: vi.fn() },
}))

import { AsistenciaService } from '../services/asistenciaService'
import { useAsistencia } from './useAsistencia'

beforeEach(() => {
  Object.values(AsistenciaService).forEach((fn) => fn.mockReset())
  AsistenciaService.mia.mockResolvedValue({ voy: false, oculta: false })
})

describe('useAsistencia', () => {
  it('sin sesión no consulta nada', () => {
    const { result } = renderHook(() => useAsistencia('e1', { activo: false }))
    expect(AsistenciaService.mia).not.toHaveBeenCalled()
    expect(result.current.voy).toBe(false)
  })

  it('con sesión carga el estado propio', async () => {
    AsistenciaService.mia.mockResolvedValue({ voy: true, oculta: true })
    const { result } = renderHook(() => useAsistencia('e1', { activo: true }))
    await waitFor(() => expect(result.current.listo).toBe(true))
    expect(result.current).toMatchObject({ voy: true, oculta: true })
  })

  it('marcar es optimista y adopta la respuesta del servidor', async () => {
    let resolver
    AsistenciaService.marcar.mockReturnValue(new Promise((r) => { resolver = r }))
    const { result } = renderHook(() => useAsistencia('e1', { activo: true }))
    await waitFor(() => expect(result.current.listo).toBe(true))

    act(() => { result.current.alternar() })
    expect(result.current.voy).toBe(true)
    expect(result.current.cargando).toBe(true)
    await act(async () => { resolver({ voy: true, oculta: false }) })
    expect(result.current).toMatchObject({ voy: true, oculta: false, cargando: false })
    expect(AsistenciaService.marcar).toHaveBeenCalledWith('e1')
  })

  it('si falla vuelve al estado anterior y avisa', async () => {
    const onError = vi.fn()
    AsistenciaService.marcar.mockRejectedValue(new Error('x'))
    const { result } = renderHook(() => useAsistencia('e1', { activo: true, onError }))
    await waitFor(() => expect(result.current.listo).toBe(true))

    await act(async () => { await result.current.alternar() })
    expect(result.current.voy).toBe(false)
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'marcar')
  })

  it('desmarcar quita la asistencia y la marca oculta', async () => {
    AsistenciaService.mia.mockResolvedValue({ voy: true, oculta: true })
    AsistenciaService.quitar.mockResolvedValue(null)
    const { result } = renderHook(() => useAsistencia('e1', { activo: true }))
    await waitFor(() => expect(result.current.voy).toBe(true))

    await act(async () => { await result.current.alternar() })
    expect(AsistenciaService.quitar).toHaveBeenCalledWith('e1')
    expect(result.current).toMatchObject({ voy: false, oculta: false })
  })

  it('cambiar oculta es optimista y revierte ante un error', async () => {
    AsistenciaService.mia.mockResolvedValue({ voy: true, oculta: false })
    AsistenciaService.ocultar.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce({ voy: true, oculta: true })
    const onError = vi.fn()
    const { result } = renderHook(() => useAsistencia('e1', { activo: true, onError }))
    await waitFor(() => expect(result.current.voy).toBe(true))

    await act(async () => { await result.current.cambiarOculta(true) })
    expect(result.current.oculta).toBe(false)
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'ocultar')

    await act(async () => { await result.current.cambiarOculta(true) })
    expect(result.current.oculta).toBe(true)
  })

  it('ignora un clic mientras hay una petición en vuelo', async () => {
    AsistenciaService.marcar.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useAsistencia('e1', { activo: true }))
    await waitFor(() => expect(result.current.listo).toBe(true))
    act(() => { result.current.alternar() })
    act(() => { result.current.alternar() })
    expect(AsistenciaService.marcar).toHaveBeenCalledTimes(1)
  })
})
