import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/notificacionesService', () => ({
  notificacionesService: { noLeidas: vi.fn() },
}))

import { notificacionesService } from '../services/notificacionesService'
import { useNoLeidas, avisarNoLeidas } from './useNoLeidas'

function ocultarPestana(oculta) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta })
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (oculta ? 'hidden' : 'visible') })
}

beforeEach(() => {
  vi.useFakeTimers()
  notificacionesService.noLeidas.mockReset().mockResolvedValue(3)
  ocultarPestana(false)
})
afterEach(() => {
  vi.useRealTimers()
  ocultarPestana(false)
})

describe('useNoLeidas', () => {
  it('con sesión consulta al montar y devuelve la cantidad', async () => {
    const { result } = renderHook(() => useNoLeidas(true))
    await act(async () => {})
    expect(notificacionesService.noLeidas).toHaveBeenCalledTimes(1)
    expect(result.current).toBe(3)
  })

  it('sin sesión no consulta nunca', async () => {
    const { result } = renderHook(() => useNoLeidas(false))
    await act(async () => { vi.advanceTimersByTime(180000) })
    expect(notificacionesService.noLeidas).not.toHaveBeenCalled()
    expect(result.current).toBe(0)
  })

  it('vuelve a consultar cada 60 segundos mientras la pestaña está visible', async () => {
    renderHook(() => useNoLeidas(true))
    await act(async () => {})
    await act(async () => { vi.advanceTimersByTime(60000) })
    expect(notificacionesService.noLeidas).toHaveBeenCalledTimes(2)
    await act(async () => { vi.advanceTimersByTime(60000) })
    expect(notificacionesService.noLeidas).toHaveBeenCalledTimes(3)
  })

  it('con la pestaña oculta no consulta', async () => {
    renderHook(() => useNoLeidas(true))
    await act(async () => {})
    ocultarPestana(true)
    await act(async () => { vi.advanceTimersByTime(180000) })
    expect(notificacionesService.noLeidas).toHaveBeenCalledTimes(1)
  })

  it('al volver a ser visible consulta de inmediato', async () => {
    renderHook(() => useNoLeidas(true))
    await act(async () => {})
    ocultarPestana(true)
    ocultarPestana(false)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(notificacionesService.noLeidas).toHaveBeenCalledTimes(2)
  })

  it('al recuperar el foco de la ventana consulta', async () => {
    renderHook(() => useNoLeidas(true))
    await act(async () => {})
    await act(async () => { window.dispatchEvent(new Event('focus')) })
    expect(notificacionesService.noLeidas).toHaveBeenCalledTimes(2)
  })

  it('al desmontar deja de consultar y de escuchar', async () => {
    const { unmount } = renderHook(() => useNoLeidas(true))
    await act(async () => {})
    unmount()
    await act(async () => {
      vi.advanceTimersByTime(180000)
      window.dispatchEvent(new Event('focus'))
    })
    expect(notificacionesService.noLeidas).toHaveBeenCalledTimes(1)
  })

  it('un error de red no rompe ni cambia el contador', async () => {
    notificacionesService.noLeidas.mockRejectedValueOnce(new Error('sin red'))
    const { result } = renderHook(() => useNoLeidas(true))
    await act(async () => {})
    expect(result.current).toBe(0)
    await act(async () => { vi.advanceTimersByTime(60000) })
    expect(result.current).toBe(3)
  })

  it('avisarNoLeidas actualiza el contador sin esperar al próximo ciclo', async () => {
    const { result } = renderHook(() => useNoLeidas(true))
    await act(async () => {})
    act(() => avisarNoLeidas(0))
    expect(result.current).toBe(0)
  })
})
