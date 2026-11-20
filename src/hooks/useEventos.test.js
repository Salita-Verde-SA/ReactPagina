import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'

vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))

import { buscarEventos } from '../services/eventosService'
import { useEventos } from './useEventos'

const pagina = (ids) => ({ contenido: ids.map((id) => ({ id })), pagina: 0, tamanio: 12, totalElementos: ids.length, totalPaginas: 1 })

beforeEach(() => buscarEventos.mockReset())

describe('useEventos', () => {
  it('pasa de cargando a datos', async () => {
    buscarEventos.mockResolvedValue(pagina(['a']))
    const { result } = renderHook(() => useEventos({ orden: 'fecha' }))
    expect(result.current.cargando).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.datos.contenido).toHaveLength(1)
    expect(result.current.error).toBeNull()
    expect(buscarEventos).toHaveBeenCalledWith({ orden: 'fecha' }, expect.objectContaining({ signal: expect.any(AbortSignal) }))
  })

  it('expone el error y permite reintentar', async () => {
    buscarEventos.mockRejectedValueOnce(new Error('Error 500')).mockResolvedValueOnce(pagina(['b']))
    const { result } = renderHook(() => useEventos({ orden: 'fecha' }))
    await waitFor(() => expect(result.current.error).toBe('Error 500'))
    expect(result.current.datos).toBeNull()
    act(() => result.current.reintentar())
    await waitFor(() => expect(result.current.datos?.contenido[0].id).toBe('b'))
    expect(result.current.error).toBeNull()
  })

  it('al cambiar los filtros aborta la petición vieja y no aplica su respuesta', async () => {
    let resolverVieja
    buscarEventos.mockImplementationOnce(() => new Promise((res) => { resolverVieja = res }))
    buscarEventos.mockResolvedValueOnce(pagina(['nueva']))
    const { result, rerender } = renderHook(({ f }) => useEventos(f), { initialProps: { f: { genero: 'rock' } } })
    const primeraSenal = buscarEventos.mock.calls[0][1].signal
    rerender({ f: { genero: 'techno' } })
    expect(primeraSenal.aborted).toBe(true)
    await waitFor(() => expect(result.current.datos?.contenido[0].id).toBe('nueva'))
    await act(async () => resolverVieja(pagina(['vieja'])))
    expect(result.current.datos.contenido[0].id).toBe('nueva')
  })

  it('no repite la consulta si los filtros son iguales por valor', async () => {
    buscarEventos.mockResolvedValue(pagina(['a']))
    const { rerender } = renderHook(({ f }) => useEventos(f), { initialProps: { f: { genero: 'rock' } } })
    await waitFor(() => expect(buscarEventos).toHaveBeenCalledTimes(1))
    rerender({ f: { genero: 'rock' } })
    expect(buscarEventos).toHaveBeenCalledTimes(1)
  })

  it('ignora los errores de aborto', async () => {
    buscarEventos.mockImplementationOnce((_f, { signal }) => new Promise((_res, rej) => {
      signal.addEventListener('abort', () => rej(new DOMException('abortado', 'AbortError')))
    }))
    buscarEventos.mockResolvedValueOnce(pagina(['c']))
    const { result, rerender } = renderHook(({ f }) => useEventos(f), { initialProps: { f: { q: 'a' } } })
    rerender({ f: { q: 'b' } })
    await waitFor(() => expect(result.current.datos?.contenido[0].id).toBe('c'))
    expect(result.current.error).toBeNull()
  })
})
