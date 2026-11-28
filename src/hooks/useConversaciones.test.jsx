import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/chatService', () => ({ chatService: { listar: vi.fn() } }))

import { chatService } from '../services/chatService'
import { useConversaciones } from './useConversaciones'
import { avisarNoLeidosChat } from './useNoLeidosChat'

function ocultarPestana(oculta) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta })
}
const pagina = (ids) => ({ contenido: ids.map((id) => ({ id })), pagina: 0, tamanio: 50, totalElementos: ids.length, totalPaginas: 1 })

beforeEach(() => {
  vi.useFakeTimers()
  ocultarPestana(false)
  chatService.listar.mockReset().mockResolvedValue(pagina(['a', 'b']))
})
afterEach(() => {
  vi.useRealTimers()
  ocultarPestana(false)
})

describe('useConversaciones', () => {
  it('carga la lista al montar', async () => {
    const { result } = renderHook(() => useConversaciones(true))
    expect(result.current.cargando).toBe(true)
    await act(async () => {})
    expect(result.current.conversaciones.map((c) => c.id)).toEqual(['a', 'b'])
    expect(result.current.cargando).toBe(false)
  })

  it('sin sesión no consulta', async () => {
    renderHook(() => useConversaciones(false))
    await act(async () => { vi.advanceTimersByTime(90000) })
    expect(chatService.listar).not.toHaveBeenCalled()
  })

  it('refresca cada 2 segundos con la pestaña visible (los mensajes nuevos llegan solos) y se pausa oculta', async () => {
    renderHook(() => useConversaciones(true))
    await act(async () => {})
    await act(async () => { vi.advanceTimersByTime(1999) })
    expect(chatService.listar).toHaveBeenCalledTimes(1)
    await act(async () => { vi.advanceTimersByTime(1) })
    expect(chatService.listar).toHaveBeenCalledTimes(2)
    ocultarPestana(true)
    await act(async () => { vi.advanceTimersByTime(90000) })
    expect(chatService.listar).toHaveBeenCalledTimes(2)
  })

  it('no superpone pedidos: si el anterior sigue en vuelo, saltea el tick', async () => {
    let resolver
    chatService.listar.mockReturnValueOnce(new Promise((r) => { resolver = r }))
    renderHook(() => useConversaciones(true))
    await act(async () => { vi.advanceTimersByTime(6000) })
    expect(chatService.listar).toHaveBeenCalledTimes(1)
    await act(async () => { resolver(pagina(['a'])) })
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(chatService.listar).toHaveBeenCalledTimes(2)
  })

  it('refresca al avisar un cambio de no leídos (p. ej. al leer un hilo)', async () => {
    renderHook(() => useConversaciones(true))
    await act(async () => {})
    await act(async () => { avisarNoLeidosChat(0) })
    expect(chatService.listar).toHaveBeenCalledTimes(2)
  })

  it('un error en el primer pedido queda en error; en un refresco conserva la lista', async () => {
    chatService.listar.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    const { result } = renderHook(() => useConversaciones(true))
    await act(async () => {})
    expect(result.current.error.status).toBe(500)
    chatService.listar.mockResolvedValueOnce(pagina(['a']))
    await act(async () => { result.current.reintentar() })
    expect(result.current.error).toBe(null)
    chatService.listar.mockRejectedValue(new Error('red'))
    await act(async () => { vi.advanceTimersByTime(30000) })
    expect(result.current.conversaciones.map((c) => c.id)).toEqual(['a'])
    expect(result.current.error).toBe(null)
  })

  it('al desmontar aborta la consulta pendiente', async () => {
    let senal
    chatService.listar.mockImplementation((_p, _s, opciones) => {
      senal = opciones.signal
      return new Promise(() => {})
    })
    const { unmount } = renderHook(() => useConversaciones(true))
    await act(async () => {})
    unmount()
    expect(senal.aborted).toBe(true)
  })
})
