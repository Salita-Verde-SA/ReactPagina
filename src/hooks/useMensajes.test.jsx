import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/chatService', () => ({
  chatService: { mensajes: vi.fn(), enviar: vi.fn(), marcarLeidos: vi.fn(), escribiendo: vi.fn(), eliminar: vi.fn() },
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
  chatService.escribiendo.mockReset().mockResolvedValue(undefined)
  chatService.eliminar.mockReset().mockResolvedValue(null)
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

  it('cada 2 segundos pide solo los nuevos con despuesDe y los agrega sin duplicar', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')]))
    const { result } = montar()
    await act(async () => {})
    chatService.mensajes.mockResolvedValue(resp([msg('1', 'otro'), msg('2', 'otro')]))
    await act(async () => { vi.advanceTimersByTime(2000) })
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
    await act(async () => { vi.advanceTimersByTime(2000) })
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
    await act(async () => { vi.advanceTimersByTime(2000) })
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
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(chatService.marcarLeidos).toHaveBeenCalledTimes(1)
    chatService.mensajes.mockResolvedValue(resp([msg('2', 'otro')]))
    await act(async () => { vi.advanceTimersByTime(2000) })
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
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(result.current.soloLectura).toBe(true)
    expect(result.current.vistoHastaId).toBe('7')
  })

  it('tras 2 minutos sin novedades sondea cada 10 s y vuelve a 2 s con un mensaje nuevo', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')]))
    const { result } = montar()
    await act(async () => {})
    chatService.mensajes.mockResolvedValue(resp([]))
    await act(async () => { vi.advanceTimersByTime(121000) })
    const n = chatService.mensajes.mock.calls.length
    await act(async () => { vi.advanceTimersByTime(5000) })
    expect(chatService.mensajes).toHaveBeenCalledTimes(n) // ya en modo lento
    await act(async () => { vi.advanceTimersByTime(5000) })
    expect(chatService.mensajes).toHaveBeenCalledTimes(n + 1)
    chatService.mensajes.mockResolvedValue(resp([msg('2', 'otro')]))
    await act(async () => { vi.advanceTimersByTime(10000) })
    expect(result.current.mensajes).toHaveLength(2)
    const m = chatService.mensajes.mock.calls.length
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(chatService.mensajes).toHaveBeenCalledTimes(m + 1) // de nuevo cada 2 s
  })

  it('la actividad del usuario (avisarActividad) devuelve el ritmo de 2 s', async () => {
    const { result } = montar()
    await act(async () => {})
    await act(async () => { vi.advanceTimersByTime(125000) })
    await act(async () => { result.current.avisarActividad() })
    const n = chatService.mensajes.mock.calls.length
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(chatService.mensajes).toHaveBeenCalledTimes(n + 1)
  })

  it('una pulsación de tecla en la ventana también cuenta como actividad', async () => {
    montar()
    await act(async () => {})
    await act(async () => { vi.advanceTimersByTime(125000) })
    await act(async () => { window.dispatchEvent(new Event('keydown')) })
    const n = chatService.mensajes.mock.calls.length
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(chatService.mensajes).toHaveBeenCalledTimes(n + 1)
  })

  it('al ocultar la pestaña aborta el sondeo en vuelo', async () => {
    montar()
    await act(async () => {})
    let senal
    chatService.mensajes.mockImplementation((_id, _p, opciones) => {
      senal = opciones.signal
      return new Promise(() => {})
    })
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(senal.aborted).toBe(false)
    ocultarPestana(true)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(senal.aborted).toBe(true)
  })

  it('otroEscribiendo sigue la respuesta y se apaga cuando llega un mensaje del otro', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'yo')]))
    const { result } = montar()
    await act(async () => {})
    expect(result.current.otroEscribiendo).toBe(false)
    chatService.mensajes.mockResolvedValue(resp([], { otroEscribiendo: true }))
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(result.current.otroEscribiendo).toBe(true)
    chatService.mensajes.mockResolvedValue(resp([msg('2', 'otro')], { otroEscribiendo: true }))
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(result.current.otroEscribiendo).toBe(false)
  })

  it('avisarEscribiendo llama al servicio e ignora sus errores', async () => {
    const { result } = montar()
    await act(async () => {})
    chatService.escribiendo.mockRejectedValue(new Error('429'))
    await act(async () => { result.current.avisarEscribiendo() })
    expect(chatService.escribiendo).toHaveBeenCalledWith('c1')
  })
})

describe('useMensajes: eliminar y sincronización de eliminados', () => {
  const MARCA_1 = '2026-11-22T12:00:00Z'
  const MARCA_2 = '2026-11-22T12:00:02Z'

  it('guarda la marca y la envía como cambiosDesde en el sondeo, no en la carga inicial', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro')], { marca: MARCA_1, eliminados: [] }))
    montar()
    await act(async () => {})
    expect(chatService.mensajes.mock.calls[0][1]).toEqual({ tamanio: 30 })
    chatService.mensajes.mockResolvedValue(resp([], { marca: MARCA_2, eliminados: [] }))
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(chatService.mensajes).toHaveBeenLastCalledWith('c1', { despuesDe: '1', cambiosDesde: MARCA_1 }, expect.anything())
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(chatService.mensajes).toHaveBeenLastCalledWith('c1', { despuesDe: '1', cambiosDesde: MARCA_2 }, expect.anything())
  })

  it('aplica los eliminados como lápidas e ignora ids no cargados', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro', 'hola'), msg('2', 'yo', 'chau')], { marca: MARCA_1 }))
    const { result } = montar()
    await act(async () => {})
    chatService.mensajes.mockResolvedValue(resp([], { marca: MARCA_2, eliminados: ['1', '77'] }))
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(result.current.mensajes[0]).toMatchObject({ id: '1', eliminado: true, texto: null })
    expect(result.current.mensajes[1].texto).toBe('chau')
    expect(result.current.mensajes).toHaveLength(2)
  })

  it('ahoraServidor aplica el desfase entre la marca del servidor y el reloj local', async () => {
    const marca = new Date(Date.now() + 90000).toISOString() // el servidor va 90 s adelantado
    chatService.mensajes.mockResolvedValueOnce(resp([], { marca }))
    const { result } = montar()
    await act(async () => {})
    expect(Math.abs(result.current.ahoraServidor() - (Date.now() + 90000))).toBeLessThan(50)
    await act(async () => { vi.advanceTimersByTime(1000) })
    expect(Math.abs(result.current.ahoraServidor() - (Date.now() + 90000))).toBeLessThan(2100)
  })

  it('eliminar para todos pone la lápida enseguida y conserva la respuesta del servidor', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'yo', 'hola')], { marca: MARCA_1 }))
    const { result } = montar()
    await act(async () => {})
    let resolver
    chatService.eliminar.mockReturnValue(new Promise((r) => { resolver = r }))
    let promesa
    act(() => { promesa = result.current.eliminar(result.current.mensajes[0], 'todos') })
    expect(result.current.mensajes[0]).toMatchObject({ eliminado: true, texto: null })
    expect(chatService.eliminar).toHaveBeenCalledWith('c1', '1', 'todos')
    await act(async () => { resolver({ id: '1', autorId: 'yo', texto: null, eliminado: true, borrableHasta: null, creado: 'x' }); await promesa })
    expect(result.current.mensajes[0]).toMatchObject({ eliminado: true, texto: null })
  })

  it('eliminar para mí quita el mensaje enseguida', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro'), msg('2', 'otro')], { marca: MARCA_1 }))
    const { result } = montar()
    await act(async () => {})
    await act(async () => { await result.current.eliminar(result.current.mensajes[0], 'mi') })
    expect(chatService.eliminar).toHaveBeenCalledWith('c1', '1', 'mi')
    expect(result.current.mensajes.map((m) => m.id)).toEqual(['2'])
  })

  it('si el servidor rechaza revierte la lápida y relanza el error', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'yo', 'hola')], { marca: MARCA_1 }))
    const { result } = montar()
    await act(async () => {})
    chatService.eliminar.mockRejectedValue(Object.assign(new Error('Ya pasaron 5 minutos'), { status: 409 }))
    let error
    await act(async () => {
      try {
        await result.current.eliminar(result.current.mensajes[0], 'todos')
      } catch (e) {
        error = e
      }
    })
    expect(error.status).toBe(409)
    expect(result.current.mensajes[0]).toMatchObject({ id: '1', texto: 'hola' })
    expect(result.current.mensajes[0].eliminado).toBeFalsy()
  })

  it('si el servidor rechaza ocultar, el mensaje vuelve a su lugar', async () => {
    chatService.mensajes.mockResolvedValueOnce(resp([msg('1', 'otro'), msg('2', 'otro'), msg('3', 'yo')], { marca: MARCA_1 }))
    const { result } = montar()
    await act(async () => {})
    chatService.eliminar.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    await act(async () => {
      await result.current.eliminar(result.current.mensajes[1], 'mi').catch(() => {})
    })
    expect(result.current.mensajes.map((m) => m.id)).toEqual(['1', '2', '3'])
  })
})
