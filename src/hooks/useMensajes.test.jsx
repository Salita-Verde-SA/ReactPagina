import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/chatService', () => ({
  chatService: { mensajes: vi.fn(), enviar: vi.fn(), marcarLeidos: vi.fn() },
}))

import { chatService } from '../services/chatService'
import { useMensajes } from './useMensajes'

const msg = (id, autorId, texto = id) => ({ id, autorId, texto, creado: '2026-11-22T12:00:00Z' })
const resp = (mensajes, extra = {}) => ({ mensajes, hayMas: false, vistoHastaId: null, soloLectura: false, ...extra })

function ocultarPestana(oculta) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta })
}

beforeEach(() => {
  vi.useFakeTimers()
  ocultarPestana(false)
  chatService.mensajes.mockReset().mockResolvedValue(resp([]))
  chatService.enviar.mockReset()
  chatService.marcarLeidos.mockReset().mockResolvedValue(0)
})
afterEach(() => {
  vi.useRealTimers()
  ocultarPestana(false)
})

const montar = (id = 'c1') => renderHook(({ id: i }) => useMensajes(i, 'yo'), { initialProps: { id } })

describe('useMensajes', () => {
  it('carga los últimos mensajes al montar', async () => {
    chatService.mensajes.mockResolvedValue(resp([msg('1', 'otro'), msg('2', 'yo')], { hayMas: true, vistoHastaId: '2' }))
    const { result } = montar()
    expect(result.current.cargando).toBe(true)
    await act(async () => {})
    expect(chatService.mensajes).toHaveBeenCalledWith('c1', { tamanio: 30 }, expect.objectContaining({ signal: expect.anything() }))
    expect(result.current.mensajes.map((m) => m.id)).toEqual(['1', '2'])
    expect(result.current.hayMas).toBe(true)
    expect(result.current.vistoHastaId).toBe('2')
    expect(result.current.cargando).toBe(false)
  })

  it('cada 4 segundos pide solo los nuevos con despuesDe y los agrega sin duplicar', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')]))
    const { result } = montar()
    await act(async () => {})
    chatService.mensajes.mockResolvedValue(resp([msg('1', 'otro'), msg('2', 'otro')]))
    await act(async () => { vi.advanceTimersByTime(4000) })
    expect(chatService.mensajes).toHaveBeenLastCalledWith('c1', { despuesDe: '1' }, expect.anything())
    expect(result.current.mensajes.map((m) => m.id)).toEqual(['1', '2'])
  })

  it('con la pestaña oculta no pide nada y al volver a ser visible pide de inmediato', async () => {
    montar()
    await act(async () => {})
    const antes = chatService.mensajes.mock.calls.length
    ocultarPestana(true)
    await act(async () => { vi.advanceTimersByTime(40000) })
    expect(chatService.mensajes).toHaveBeenCalledTimes(antes)
    ocultarPestana(false)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(chatService.mensajes).toHaveBeenCalledTimes(antes + 1)
  })

  it('no lanza una petición nueva si la anterior sigue en vuelo', async () => {
    montar()
    await act(async () => {})
    chatService.mensajes.mockImplementation(() => new Promise(() => {}))
    await act(async () => { vi.advanceTimersByTime(4000) })
    const n = chatService.mensajes.mock.calls.length
    await act(async () => { vi.advanceTimersByTime(12000) })
    expect(chatService.mensajes).toHaveBeenCalledTimes(n)
  })

  it('al desmontar aborta lo pendiente', async () => {
    let senal
    chatService.mensajes.mockImplementation((_id, _p, opciones) => {
      senal = opciones.signal
      return new Promise(() => {})
    })
    const { unmount } = montar('c2')
    await act(async () => {})
    unmount()
    expect(senal.aborted).toBe(true)
  })

  it('al cambiar de conversación reinicia la lista', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')]))
    const { result, rerender } = montar('c1')
    await act(async () => {})
    chatService.mensajes.mockResolvedValueOnce(resp([msg('9', 'otro')]))
    rerender({ id: 'c2' })
    await act(async () => {})
    expect(result.current.mensajes.map((m) => m.id)).toEqual(['9'])
  })

  it('un error de carga queda en error y se puede reintentar', async () => {
    chatService.mensajes.mockRejectedValueOnce(Object.assign(new Error('nope'), { status: 404 }))
    const { result } = montar()
    await act(async () => {})
    expect(result.current.error.status).toBe(404)
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')]))
    await act(async () => { result.current.reintentar() })
    expect(result.current.error).toBe(null)
    expect(result.current.mensajes).toHaveLength(1)
  })

  it('enviar agrega el mensaje devuelto y el siguiente sondeo no lo duplica', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')]))
    const { result } = montar()
    await act(async () => {})
    chatService.enviar.mockResolvedValue(msg('2', 'yo', 'hola'))
    await act(async () => { await result.current.enviar('hola') })
    expect(chatService.enviar).toHaveBeenCalledWith('c1', 'hola')
    expect(result.current.mensajes.map((m) => m.id)).toEqual(['1', '2'])
    chatService.mensajes.mockResolvedValue(resp([msg('2', 'yo', 'hola')]))
    await act(async () => { vi.advanceTimersByTime(4000) })
    expect(result.current.mensajes.map((m) => m.id)).toEqual(['1', '2'])
  })

  it('un error al enviar se propaga y no agrega nada', async () => {
    const { result } = montar()
    await act(async () => {})
    chatService.enviar.mockRejectedValue(Object.assign(new Error('429'), { status: 429 }))
    let error
    await act(async () => {
      try {
        await result.current.enviar('hola')
      } catch (e) {
        error = e
      }
    })
    expect(error.status).toBe(429)
    expect(result.current.mensajes).toEqual([])
  })

  it('cargarAnteriores pide antesDe con el primero y antepone sin duplicar', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('3', 'otro'), msg('4', 'yo')], { hayMas: true }))
    const { result } = montar()
    await act(async () => {})
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro'), msg('2', 'yo')], { hayMas: false }))
    await act(async () => { await result.current.cargarAnteriores() })
    expect(chatService.mensajes).toHaveBeenLastCalledWith('c1', { antesDe: '3', tamanio: 30 }, expect.anything())
    expect(result.current.mensajes.map((m) => m.id)).toEqual(['1', '2', '3', '4'])
    expect(result.current.hayMas).toBe(false)
  })

  it('marca como leídos los mensajes del otro una vez por mensaje nuevo', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')]))
    const { result } = montar()
    await act(async () => {})
    expect(chatService.marcarLeidos).toHaveBeenCalledTimes(1)
    expect(chatService.marcarLeidos).toHaveBeenCalledWith('c1')
    await act(async () => { vi.advanceTimersByTime(4000) })
    expect(chatService.marcarLeidos).toHaveBeenCalledTimes(1)
    chatService.mensajes.mockResolvedValue(resp([msg('2', 'otro')]))
    await act(async () => { vi.advanceTimersByTime(4000) })
    expect(chatService.marcarLeidos).toHaveBeenCalledTimes(2)
    expect(result.current.mensajes).toHaveLength(2)
  })

  it('no marca como leído con la pestaña oculta y lo hace al volver', async () => {
    ocultarPestana(true)
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')]))
    montar()
    await act(async () => {})
    expect(chatService.marcarLeidos).not.toHaveBeenCalled()
    ocultarPestana(false)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(chatService.marcarLeidos).toHaveBeenCalledTimes(1)
  })

  it('no marca como leído si el último es propio', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'yo')]))
    montar()
    await act(async () => {})
    expect(chatService.marcarLeidos).not.toHaveBeenCalled()
  })

  it('refleja soloLectura y vistoHastaId de cada respuesta', async () => {
    const { result } = montar()
    await act(async () => {})
    chatService.mensajes.mockResolvedValue(resp([], { soloLectura: true, vistoHastaId: '7' }))
    await act(async () => { vi.advanceTimersByTime(4000) })
    expect(result.current.soloLectura).toBe(true)
    expect(result.current.vistoHastaId).toBe('7')
  })
})
