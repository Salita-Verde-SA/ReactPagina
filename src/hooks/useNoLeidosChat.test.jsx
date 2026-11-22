import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/chatService', () => ({ chatService: { noLeidos: vi.fn() } }))

import { chatService } from '../services/chatService'
import { useNoLeidosChat, avisarNoLeidosChat } from './useNoLeidosChat'

function ocultarPestana(oculta) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta })
}

beforeEach(() => {
  vi.useFakeTimers()
  chatService.noLeidos.mockReset().mockResolvedValue(3)
  ocultarPestana(false)
})
afterEach(() => {
  vi.useRealTimers()
  ocultarPestana(false)
})

describe('useNoLeidosChat', () => {
  it('con sesión consulta al montar y devuelve la cantidad', async () => {
    const { result } = renderHook(() => useNoLeidosChat(true))
    await act(async () => {})
    expect(chatService.noLeidos).toHaveBeenCalledTimes(1)
    expect(result.current).toBe(3)
  })

  it('sin sesión no consulta nunca y vale 0', async () => {
    const { result } = renderHook(() => useNoLeidosChat(false))
    await act(async () => { vi.advanceTimersByTime(120000) })
    expect(chatService.noLeidos).not.toHaveBeenCalled()
    expect(result.current).toBe(0)
  })

  it('vuelve a consultar cada 30 segundos con la pestaña visible', async () => {
    renderHook(() => useNoLeidosChat(true))
    await act(async () => {})
    await act(async () => { vi.advanceTimersByTime(30000) })
    expect(chatService.noLeidos).toHaveBeenCalledTimes(2)
    await act(async () => { vi.advanceTimersByTime(60000) })
    expect(chatService.noLeidos).toHaveBeenCalledTimes(4)
  })

  it('pausa con la pestaña oculta y consulta de inmediato al volver', async () => {
    renderHook(() => useNoLeidosChat(true))
    await act(async () => {})
    ocultarPestana(true)
    await act(async () => { vi.advanceTimersByTime(120000) })
    expect(chatService.noLeidos).toHaveBeenCalledTimes(1)
    ocultarPestana(false)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(chatService.noLeidos).toHaveBeenCalledTimes(2)
  })

  it('un aviso actualiza el valor sin esperar al intervalo', async () => {
    const { result } = renderHook(() => useNoLeidosChat(true))
    await act(async () => {})
    act(() => avisarNoLeidosChat(0))
    expect(result.current).toBe(0)
  })

  it('un error conserva el último valor', async () => {
    const { result } = renderHook(() => useNoLeidosChat(true))
    await act(async () => {})
    chatService.noLeidos.mockRejectedValue(new Error('red'))
    await act(async () => { vi.advanceTimersByTime(30000) })
    expect(result.current).toBe(3)
  })

  it('al desmontar aborta la consulta en vuelo y deja de consultar', async () => {
    let senal
    chatService.noLeidos.mockImplementation((opciones) => {
      senal = opciones?.signal
      return new Promise(() => {})
    })
    const { unmount } = renderHook(() => useNoLeidosChat(true))
    await act(async () => {})
    unmount()
    expect(senal.aborted).toBe(true)
    await act(async () => { vi.advanceTimersByTime(120000) })
    expect(chatService.noLeidos).toHaveBeenCalledTimes(1)
  })
})
