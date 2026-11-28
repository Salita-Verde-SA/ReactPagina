import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/chatService', () => ({ chatService: { escribiendoLista: vi.fn() } }))

import { chatService } from '../services/chatService'
import { useEscribiendoLista, INTERVALO_ESCRIBIENDO_LISTA_MS } from './useEscribiendoLista'

function ocultarPestana(oculta) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta })
}

const respuesta = { conversaciones: [{ id: 'c1', personas: [{ id: 'u2', nombre: 'Ana' }] }] }

beforeEach(() => {
  vi.useFakeTimers()
  chatService.escribiendoLista.mockReset().mockResolvedValue(respuesta)
  ocultarPestana(false)
})
afterEach(() => {
  vi.useRealTimers()
  ocultarPestana(false)
})

describe('useEscribiendoLista', () => {
  it('el intervalo es de 3 segundos', () => {
    expect(INTERVALO_ESCRIBIENDO_LISTA_MS).toBe(3000)
  })

  it('consulta al montar y devuelve un mapa id de conversación a personas', async () => {
    const { result } = renderHook(() => useEscribiendoLista())
    await act(async () => {})
    expect(chatService.escribiendoLista).toHaveBeenCalledTimes(1)
    expect(result.current).toEqual({ c1: [{ id: 'u2', nombre: 'Ana' }] })
  })

  it('sondea cada 3 s y refleja que alguien dejó de escribir', async () => {
    const { result } = renderHook(() => useEscribiendoLista())
    await act(async () => {})
    chatService.escribiendoLista.mockResolvedValue({ conversaciones: [] })
    await act(async () => { vi.advanceTimersByTime(3000) })
    expect(chatService.escribiendoLista).toHaveBeenCalledTimes(2)
    expect(result.current).toEqual({})
    await act(async () => { vi.advanceTimersByTime(6000) })
    expect(chatService.escribiendoLista).toHaveBeenCalledTimes(4)
  })

  it('pausa con la pestaña oculta y retoma de inmediato al volver a ser visible', async () => {
    renderHook(() => useEscribiendoLista())
    await act(async () => {})
    ocultarPestana(true)
    await act(async () => { vi.advanceTimersByTime(30000) })
    expect(chatService.escribiendoLista).toHaveBeenCalledTimes(1)
    ocultarPestana(false)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(chatService.escribiendoLista).toHaveBeenCalledTimes(2)
  })

  it('aborta la consulta pendiente y deja de sondear al desmontar', async () => {
    const { unmount } = renderHook(() => useEscribiendoLista())
    await act(async () => {})
    const opciones = chatService.escribiendoLista.mock.calls[0][0]
    expect(opciones.signal.aborted).toBe(false)
    unmount()
    expect(opciones.signal.aborted).toBe(true)
    await act(async () => { vi.advanceTimersByTime(30000) })
    expect(chatService.escribiendoLista).toHaveBeenCalledTimes(1)
  })

  it('un error es silencioso: no lanza y limpia lo que había', async () => {
    const { result } = renderHook(() => useEscribiendoLista())
    await act(async () => {})
    expect(result.current).toHaveProperty('c1')
    chatService.escribiendoLista.mockRejectedValue(new Error('sin red'))
    await act(async () => { vi.advanceTimersByTime(3000) })
    expect(result.current).toEqual({})
  })

  it('con activo en falso no consulta nunca', async () => {
    const { result } = renderHook(() => useEscribiendoLista(false))
    await act(async () => { vi.advanceTimersByTime(30000) })
    expect(chatService.escribiendoLista).not.toHaveBeenCalled()
    expect(result.current).toEqual({})
  })
})
