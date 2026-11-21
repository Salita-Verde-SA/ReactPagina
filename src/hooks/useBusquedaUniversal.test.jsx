import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/busquedaService', () => ({ buscarTodo: vi.fn() }))
import { buscarTodo } from '../services/busquedaService'
import { useBusquedaUniversal } from './useBusquedaUniversal'

const respuesta = (tag) => ({ eventos: [], lugares: [], personas: [{ id: tag, username: tag }] })

beforeEach(() => {
  vi.useFakeTimers()
  buscarTodo.mockReset()
  buscarTodo.mockImplementation(async (q) => respuesta(q))
})
afterEach(() => vi.useRealTimers())

describe('useBusquedaUniversal', () => {
  it('con menos de 2 caracteres no consulta', async () => {
    const { result } = renderHook(() => useBusquedaUniversal('j'))
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
    expect(buscarTodo).not.toHaveBeenCalled()
    expect(result.current.resultados).toBeNull()
  })

  it('espera 250 ms antes de consultar y devuelve los resultados', async () => {
    const { result } = renderHook(() => useBusquedaUniversal('jua'))
    await act(async () => { await vi.advanceTimersByTimeAsync(249) })
    expect(buscarTodo).not.toHaveBeenCalled()
    expect(result.current.cargando).toBe(true)
    await act(async () => { await vi.advanceTimersByTimeAsync(1) })
    expect(buscarTodo).toHaveBeenCalledWith('jua', 5, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(result.current.resultados.personas[0].id).toBe('jua')
    expect(result.current.cargando).toBe(false)
  })

  it('escribir más rápido que el retardo hace una sola petición', async () => {
    const { rerender } = renderHook(({ t }) => useBusquedaUniversal(t), { initialProps: { t: 'ju' } })
    await act(async () => { await vi.advanceTimersByTimeAsync(200) })
    rerender({ t: 'jua' })
    await act(async () => { await vi.advanceTimersByTimeAsync(300) })
    expect(buscarTodo).toHaveBeenCalledTimes(1)
    expect(buscarTodo.mock.calls[0][0]).toBe('jua')
  })

  it('aborta la petición vieja y descarta su respuesta', async () => {
    const señales = []
    const resolvers = {}
    buscarTodo.mockImplementation((q, _l, { signal }) => {
      señales.push(signal)
      return new Promise((resolve) => { resolvers[q] = () => resolve(respuesta(q)) })
    })
    const { result, rerender } = renderHook(({ t }) => useBusquedaUniversal(t), { initialProps: { t: 'ju' } })
    await act(async () => { await vi.advanceTimersByTimeAsync(250) })
    rerender({ t: 'jua' })
    expect(señales[0].aborted).toBe(true)
    await act(async () => { await vi.advanceTimersByTimeAsync(250) })
    await act(async () => { resolvers.ju(); resolvers.jua() })
    expect(result.current.resultados.personas[0].id).toBe('jua')
  })

  it('un error muestra el mensaje y no deja datos viejos', async () => {
    buscarTodo.mockRejectedValue(new Error('Error 500 en la petición'))
    const { result } = renderHook(() => useBusquedaUniversal('jua'))
    await act(async () => { await vi.advanceTimersByTimeAsync(300) })
    expect(result.current.error).toBeTruthy()
    expect(result.current.resultados).toBeNull()
  })

  it('al borrar el texto vuelve al estado inicial', async () => {
    const { result, rerender } = renderHook(({ t }) => useBusquedaUniversal(t), { initialProps: { t: 'jua' } })
    await act(async () => { await vi.advanceTimersByTimeAsync(300) })
    expect(result.current.resultados).not.toBeNull()
    rerender({ t: '' })
    expect(result.current.resultados).toBeNull()
  })
})
