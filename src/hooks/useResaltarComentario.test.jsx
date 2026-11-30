import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'

let reducido = false
vi.mock('./usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: () => reducido }))

import { useResaltarComentario } from './useResaltarComentario'

const base = (extra = {}) => ({
  id: 'c2',
  items: [{ id: 'c1' }, { id: 'c2' }],
  hayAnteriores: false,
  cargando: false,
  cargandoMas: false,
  verAnteriores: vi.fn(),
  alEncontrar: vi.fn(),
  ...extra,
})

beforeEach(() => {
  vi.useFakeTimers()
  reducido = false
})
afterEach(() => vi.useRealTimers())

describe('useResaltarComentario', () => {
  it('resalta el comentario cuando ya está cargado, avisa para llevarlo a la vista y lo apaga a los 1,5 s', () => {
    const props = base()
    const { result } = renderHook(() => useResaltarComentario(props))
    expect(result.current).toBe('c2')
    expect(props.alEncontrar).toHaveBeenCalledWith('c2')
    act(() => vi.advanceTimersByTime(1499))
    expect(result.current).toBe('c2')
    act(() => vi.advanceTimersByTime(2))
    expect(result.current).toBeNull()
  })

  it('espera a que termine de cargar', () => {
    const props = base({ cargando: true, items: [] })
    const { result, rerender } = renderHook((p) => useResaltarComentario(p), { initialProps: props })
    expect(result.current).toBeNull()
    expect(props.alEncontrar).not.toHaveBeenCalled()
    rerender(base({ cargando: false, alEncontrar: props.alEncontrar }))
    expect(result.current).toBe('c2')
  })

  it('si no está en la primera página pide las anteriores, hasta 3 veces', () => {
    const verAnteriores = vi.fn()
    const alEncontrar = vi.fn()
    const inicial = base({ items: [{ id: 'c9' }], hayAnteriores: true, verAnteriores, alEncontrar })
    const { result, rerender } = renderHook((p) => useResaltarComentario(p), { initialProps: inicial })
    expect(verAnteriores).toHaveBeenCalledTimes(1)
    rerender({ ...inicial, items: [{ id: 'c8' }, { id: 'c9' }] })
    expect(verAnteriores).toHaveBeenCalledTimes(2)
    rerender({ ...inicial, items: [{ id: 'c7' }, { id: 'c8' }, { id: 'c9' }] })
    expect(verAnteriores).toHaveBeenCalledTimes(3)
    rerender({ ...inicial, items: [{ id: 'c6' }, { id: 'c7' }, { id: 'c8' }, { id: 'c9' }] })
    expect(verAnteriores).toHaveBeenCalledTimes(3)
    expect(result.current).toBeNull()
    expect(alEncontrar).not.toHaveBeenCalled()
  })

  it('lo encuentra en una página anterior y lo resalta', () => {
    const verAnteriores = vi.fn()
    const inicial = base({ items: [{ id: 'c9' }], hayAnteriores: true, verAnteriores })
    const { result, rerender } = renderHook((p) => useResaltarComentario(p), { initialProps: inicial })
    rerender({ ...inicial, items: [{ id: 'c2' }, { id: 'c9' }], hayAnteriores: false })
    expect(result.current).toBe('c2')
  })

  it('si el comentario no existe (o no hay id) no resalta nada', () => {
    const sin = base({ id: 'c99' })
    expect(renderHook(() => useResaltarComentario(sin)).result.current).toBeNull()
    const vacio = base({ id: null })
    expect(renderHook(() => useResaltarComentario(vacio)).result.current).toBeNull()
    expect(sin.alEncontrar).not.toHaveBeenCalled()
  })

  it('con movimiento reducido lo lleva a la vista pero no resalta', () => {
    reducido = true
    const props = base()
    const { result } = renderHook(() => useResaltarComentario(props))
    expect(result.current).toBeNull()
    expect(props.alEncontrar).toHaveBeenCalledWith('c2')
  })

  it('resalta una sola vez aunque cambien los comentarios', () => {
    const props = base()
    const { result, rerender } = renderHook((p) => useResaltarComentario(p), { initialProps: props })
    act(() => vi.advanceTimersByTime(2000))
    rerender({ ...props, items: [...props.items, { id: 'c3' }] })
    expect(result.current).toBeNull()
    expect(props.alEncontrar).toHaveBeenCalledTimes(1)
  })
})
