import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useEsperaLarga } from './useEsperaLarga'
import { usePrefiereMenosMovimiento } from './usePrefiereMenosMovimiento'
import { useTemaActual } from './useTemaActual'
import { useSistemaClaro } from './useSistemaClaro'

describe('useEsperaLarga', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('una carga de 500 ms nunca devuelve true', () => {
    const { result, rerender } = renderHook(({ c }) => useEsperaLarga(c), { initialProps: { c: true } })
    act(() => vi.advanceTimersByTime(500))
    expect(result.current).toBe(false)
    rerender({ c: false })
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current).toBe(false)
  })

  it('devuelve true cuando la carga supera 2000 ms y vuelve a false al terminar', () => {
    const { result, rerender } = renderHook(({ c }) => useEsperaLarga(c), { initialProps: { c: true } })
    act(() => vi.advanceTimersByTime(1999))
    expect(result.current).toBe(false)
    act(() => vi.advanceTimersByTime(2))
    expect(result.current).toBe(true)
    rerender({ c: false })
    expect(result.current).toBe(false)
  })

  it('reinicia el conteo en cada carga', () => {
    const { result, rerender } = renderHook(({ c }) => useEsperaLarga(c), { initialProps: { c: true } })
    act(() => vi.advanceTimersByTime(1500))
    rerender({ c: false })
    rerender({ c: true })
    act(() => vi.advanceTimersByTime(1500))
    expect(result.current).toBe(false)
    act(() => vi.advanceTimersByTime(600))
    expect(result.current).toBe(true)
  })

  it('respeta un umbral personalizado', () => {
    const { result } = renderHook(() => useEsperaLarga(true, 300))
    act(() => vi.advanceTimersByTime(301))
    expect(result.current).toBe(true)
  })
})

describe('usePrefiereMenosMovimiento', () => {
  let oyentes
  let coincide
  beforeEach(() => {
    oyentes = []
    coincide = false
    window.matchMedia = vi.fn().mockImplementation(() => ({
      get matches() {
        return coincide
      },
      addEventListener: (_, fn) => oyentes.push(fn),
      removeEventListener: (_, fn) => {
        oyentes = oyentes.filter((o) => o !== fn)
      },
    }))
  })

  it('refleja el valor inicial de la media query', () => {
    coincide = true
    const { result } = renderHook(() => usePrefiereMenosMovimiento())
    expect(result.current).toBe(true)
  })

  it('escucha el evento change y se desuscribe al desmontar', () => {
    const { result, unmount } = renderHook(() => usePrefiereMenosMovimiento())
    expect(result.current).toBe(false)
    act(() => oyentes.forEach((fn) => fn({ matches: true })))
    expect(result.current).toBe(true)
    unmount()
    expect(oyentes).toHaveLength(0)
  })
})

describe('useTemaActual', () => {
  afterEach(() => document.body.classList.remove('claro'))

  it('devuelve dark sin la clase claro y light con ella', () => {
    const { result } = renderHook(() => useTemaActual())
    expect(result.current).toBe('dark')
    act(() => document.body.classList.add('claro'))
    return vi.waitFor(() => expect(result.current).toBe('light'))
  })

  it('vuelve a dark al quitar la clase', async () => {
    document.body.classList.add('claro')
    const { result } = renderHook(() => useTemaActual())
    expect(result.current).toBe('light')
    act(() => document.body.classList.remove('claro'))
    await vi.waitFor(() => expect(result.current).toBe('dark'))
  })
})

describe('useSistemaClaro', () => {
  it('lee prefers-color-scheme: light y reacciona a los cambios', () => {
    let oyente
    let coincide = true
    window.matchMedia = vi.fn().mockImplementation((consulta) => ({
      get matches() {
        return consulta.includes('light') && coincide
      },
      addEventListener: (_, fn) => {
        oyente = fn
      },
      removeEventListener: () => {},
    }))
    const { result } = renderHook(() => useSistemaClaro())
    expect(result.current).toBe(true)
    act(() => oyente({ matches: false }))
    expect(result.current).toBe(false)
  })
})
