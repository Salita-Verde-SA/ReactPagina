import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { usePulsacionLarga } from './usePulsacionLarga'

const toque = (x = 100, y = 100, extra = {}) => ({ pointerType: 'touch', clientX: x, clientY: y, ...extra })

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('usePulsacionLarga', () => {
  it('dispara a los 500 ms de mantener el dedo quieto', () => {
    const alDisparar = vi.fn()
    const { result } = renderHook(() => usePulsacionLarga(alDisparar))
    act(() => result.current.onPointerDown(toque()))
    act(() => { vi.advanceTimersByTime(499) })
    expect(alDisparar).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1) })
    expect(alDisparar).toHaveBeenCalledTimes(1)
  })

  it('soltar antes de tiempo cancela', () => {
    const alDisparar = vi.fn()
    const { result } = renderHook(() => usePulsacionLarga(alDisparar))
    act(() => result.current.onPointerDown(toque()))
    act(() => { vi.advanceTimersByTime(300) })
    act(() => result.current.onPointerUp())
    act(() => { vi.advanceTimersByTime(1000) })
    expect(alDisparar).not.toHaveBeenCalled()
  })

  it('mover el dedo más de 10 px cancela, pero un temblor de 10 px no', () => {
    const alDisparar = vi.fn()
    const { result } = renderHook(() => usePulsacionLarga(alDisparar))
    act(() => result.current.onPointerDown(toque(100, 100)))
    act(() => result.current.onPointerMove(toque(106, 108))) // distancia 10
    act(() => { vi.advanceTimersByTime(500) })
    expect(alDisparar).toHaveBeenCalledTimes(1)

    alDisparar.mockClear()
    act(() => result.current.onPointerDown(toque(100, 100)))
    act(() => result.current.onPointerMove(toque(100, 111))) // distancia 11
    act(() => { vi.advanceTimersByTime(1000) })
    expect(alDisparar).not.toHaveBeenCalled()
  })

  it('cancelar el puntero (scroll del navegador) cancela', () => {
    const alDisparar = vi.fn()
    const { result } = renderHook(() => usePulsacionLarga(alDisparar))
    act(() => result.current.onPointerDown(toque()))
    act(() => result.current.onPointerCancel())
    act(() => { vi.advanceTimersByTime(1000) })
    expect(alDisparar).not.toHaveBeenCalled()
  })

  it('el mouse no inicia la pulsación larga', () => {
    const alDisparar = vi.fn()
    const { result } = renderHook(() => usePulsacionLarga(alDisparar))
    act(() => result.current.onPointerDown(toque(1, 1, { pointerType: 'mouse' })))
    act(() => { vi.advanceTimersByTime(1000) })
    expect(alDisparar).not.toHaveBeenCalled()
  })

  it('bloquea el menú contextual nativo mientras se presiona y solo entonces', () => {
    const { result } = renderHook(() => usePulsacionLarga(vi.fn()))
    const libre = { preventDefault: vi.fn() }
    result.current.onContextMenu(libre)
    expect(libre.preventDefault).not.toHaveBeenCalled()

    act(() => result.current.onPointerDown(toque()))
    const presionado = { preventDefault: vi.fn() }
    result.current.onContextMenu(presionado)
    expect(presionado.preventDefault).toHaveBeenCalled()
  })

  it('no dispara tras desmontar', () => {
    const alDisparar = vi.fn()
    const { result, unmount } = renderHook(() => usePulsacionLarga(alDisparar))
    act(() => result.current.onPointerDown(toque()))
    unmount()
    act(() => { vi.advanceTimersByTime(1000) })
    expect(alDisparar).not.toHaveBeenCalled()
  })
})
