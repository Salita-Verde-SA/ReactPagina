import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useDesplazado } from './useDesplazado'

function scrollA(y) {
  window.scrollY = y
  act(() => {
    window.dispatchEvent(new Event('scroll'))
    vi.runAllTimers()
  })
}

afterEach(() => {
  window.scrollY = 0
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useDesplazado', () => {
  it('arriba del todo vale false', () => {
    vi.useFakeTimers()
    window.scrollY = 0
    expect(renderHook(() => useDesplazado()).result.current).toBe(false)
  })

  it('el valor inicial sale del scrollY actual', () => {
    vi.useFakeTimers()
    window.scrollY = 300
    expect(renderHook(() => useDesplazado()).result.current).toBe(true)
  })

  it('cambia al desplazarse y vuelve al regresar arriba', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useDesplazado())
    scrollA(120)
    expect(result.current).toBe(true)
    scrollA(0)
    expect(result.current).toBe(false)
  })

  it('respeta el umbral (estrictamente mayor)', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useDesplazado(10))
    scrollA(10)
    expect(result.current).toBe(false)
    scrollA(11)
    expect(result.current).toBe(true)
  })

  it('usa un listener pasivo y lo quita al desmontar', () => {
    vi.useFakeTimers()
    const add = vi.spyOn(window, 'addEventListener')
    const quitar = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderHook(() => useDesplazado())
    const llamada = add.mock.calls.find(([t]) => t === 'scroll')
    expect(llamada[2]).toMatchObject({ passive: true })
    unmount()
    expect(quitar.mock.calls.some(([t, f]) => t === 'scroll' && f === llamada[1])).toBe(true)
  })
})
