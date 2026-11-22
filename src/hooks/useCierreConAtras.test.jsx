import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useCierreConAtras } from './useCierreConAtras'

let push
let back

beforeEach(() => {
  window.history.replaceState({ usr: 'previo' }, '')
  push = vi.spyOn(window.history, 'pushState')
  back = vi.spyOn(window.history, 'back').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe('useCierreConAtras', () => {
  it('cerrado no toca el historial', () => {
    renderHook(() => useCierreConAtras(false, vi.fn()))
    expect(push).not.toHaveBeenCalled()
  })

  it('al abrir empuja un marcador conservando el state previo', () => {
    renderHook(() => useCierreConAtras(true, vi.fn()))
    expect(push).toHaveBeenCalledTimes(1)
    expect(push.mock.calls[0][0]).toEqual({ usr: 'previo', buscadorAbierto: true })
    expect(window.history.state.buscadorAbierto).toBe(true)
  })

  it('popstate (atrás) cierra y no vuelve a llamar history.back()', () => {
    const alCerrar = vi.fn()
    const { rerender } = renderHook(({ abierto }) => useCierreConAtras(abierto, alCerrar), { initialProps: { abierto: true } })
    act(() => {
      window.history.replaceState({ usr: 'previo' }, '')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(alCerrar).toHaveBeenCalledTimes(1)
    rerender({ abierto: false })
    expect(back).not.toHaveBeenCalled()
  })

  it('cerrar por otra vía (Cancelar/Esc) retira el marcador con history.back() una sola vez', () => {
    const { rerender } = renderHook(({ abierto }) => useCierreConAtras(abierto, vi.fn()), { initialProps: { abierto: true } })
    rerender({ abierto: false })
    expect(back).toHaveBeenCalledTimes(1)
  })

  it('si la entrada actual ya no es el marcador (se navegó), no llama history.back()', () => {
    const { rerender } = renderHook(({ abierto }) => useCierreConAtras(abierto, vi.fn()), { initialProps: { abierto: true } })
    window.history.pushState({ usr: 'destino' }, '')
    rerender({ abierto: false })
    expect(back).not.toHaveBeenCalled()
  })

  it('marcadorActivo indica si el marcador es la entrada actual (para navegar con replace)', () => {
    const { result, rerender } = renderHook(({ abierto }) => useCierreConAtras(abierto, vi.fn()), { initialProps: { abierto: true } })
    expect(result.current()).toBe(true)
    window.history.replaceState({ usr: 'destino' }, '')
    expect(result.current()).toBe(false)
    rerender({ abierto: false })
    expect(result.current()).toBe(false)
  })

  it('reabrir tras cerrar con atrás vuelve a empujar un marcador', () => {
    const { rerender } = renderHook(({ abierto }) => useCierreConAtras(abierto, vi.fn()), { initialProps: { abierto: true } })
    rerender({ abierto: false })
    rerender({ abierto: true })
    expect(push).toHaveBeenCalledTimes(2)
  })
})
