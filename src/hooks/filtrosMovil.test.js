import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { fireEvent } from '@testing-library/react'

let reducido = false
vi.mock('./usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: () => reducido }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))

import { buscarEventos } from '../services/eventosService'
import { useOcultarAlScroll } from './useOcultarAlScroll'
import { useConteoEventos } from './useConteoEventos'

function irA(y) {
  act(() => {
    window.scrollY = y
    fireEvent.scroll(window)
  })
}

describe('useOcultarAlScroll', () => {
  beforeEach(() => {
    reducido = false
    window.scrollY = 0
  })
  afterEach(() => {
    window.scrollY = 0
  })

  it('empieza visible', () => {
    const { result } = renderHook(() => useOcultarAlScroll())
    expect(result.current).toBe(false)
  })

  it('se oculta al bajar más del umbral y reaparece al subir', () => {
    const { result } = renderHook(() => useOcultarAlScroll(8))
    irA(100)
    expect(result.current).toBe(true)
    irA(60)
    expect(result.current).toBe(false)
  })

  it('movimientos menores al umbral no cambian el estado', () => {
    const { result } = renderHook(() => useOcultarAlScroll(8))
    irA(100)
    irA(104)
    expect(result.current).toBe(true)
    irA(98)
    expect(result.current).toBe(true)
  })

  it('arriba del todo siempre está visible', () => {
    const { result } = renderHook(() => useOcultarAlScroll(8))
    irA(200)
    expect(result.current).toBe(true)
    irA(0)
    expect(result.current).toBe(false)
  })

  it('con movimiento reducido nunca se oculta', () => {
    reducido = true
    const { result } = renderHook(() => useOcultarAlScroll(8))
    irA(300)
    expect(result.current).toBe(false)
  })
})

describe('useConteoEventos', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    buscarEventos.mockReset()
    buscarEventos.mockResolvedValue({ totalElementos: 7 })
  })
  afterEach(() => vi.useRealTimers())

  it('pide el total con size=1 solo después del retardo (debounce)', async () => {
    const { result, rerender } = renderHook(({ f }) => useConteoEventos(f, true, 300), { initialProps: { f: { tipoLugar: 'BAR' } } })
    expect(buscarEventos).not.toHaveBeenCalled()
    rerender({ f: { tipoLugar: 'BAR', genero: 'techno' } })
    await act(async () => {
      vi.advanceTimersByTime(299)
    })
    expect(buscarEventos).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(2)
    })
    expect(buscarEventos).toHaveBeenCalledTimes(1)
    expect(buscarEventos.mock.calls[0][0]).toEqual({ tipoLugar: 'BAR', genero: 'techno', size: 1 })
    expect(result.current.total).toBe(7)
    expect(result.current.cargando).toBe(false)
  })

  it('inactivo no consulta', async () => {
    renderHook(() => useConteoEventos({}, false, 100))
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(buscarEventos).not.toHaveBeenCalled()
  })

  it('un error deja el total en null sin romper', async () => {
    buscarEventos.mockRejectedValue(new Error('caído'))
    const { result } = renderHook(() => useConteoEventos({}, true, 50))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    expect(result.current.total).toBeNull()
    expect(result.current.cargando).toBe(false)
  })
})
