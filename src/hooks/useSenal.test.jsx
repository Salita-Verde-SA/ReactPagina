import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useRef } from 'react'

const registrar = vi.fn(() => true)
vi.mock('../services/senalesService', () => ({ senalesService: { registrar: (...a) => registrar(...a) } }))

import { tramoDePermanencia, useSenalTarjeta, useSenalVista } from './useSenal'

function visibilidad(estado) {
  Object.defineProperty(document, 'visibilityState', { value: estado, configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('tramoDePermanencia', () => {
  it.each([
    [0, 'CORTA'],
    [9_999, 'CORTA'],
    [10_000, 'MEDIA'],
    [60_000, 'MEDIA'],
    [60_001, 'LARGA'],
    [300_000, 'LARGA'],
  ])('%i ms es %s', (ms, tramo) => {
    expect(tramoDePermanencia(ms)).toBe(tramo)
  })
})

describe('useSenalVista', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    registrar.mockClear()
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
  })
  afterEach(() => vi.useRealTimers())

  it('envia el tramo MEDIA al salir tras 20 s visibles', () => {
    const { unmount } = renderHook(() => useSenalVista('e1'))
    vi.advanceTimersByTime(20_000)
    expect(registrar).not.toHaveBeenCalled()
    unmount()
    expect(registrar).toHaveBeenCalledWith({ tipo: 'VISTA_DETALLE', publicacionId: 'e1', permanencia: 'MEDIA' })
  })

  it('suma solo mientras la pestaña esta visible: 20 s visibles y 5 min oculta siguen siendo MEDIA', () => {
    const { unmount } = renderHook(() => useSenalVista('e1'))
    vi.advanceTimersByTime(20_000)
    visibilidad('hidden')
    vi.advanceTimersByTime(5 * 60_000)
    visibilidad('visible')
    unmount()
    expect(registrar).toHaveBeenCalledTimes(1)
    expect(registrar.mock.calls[0][0].permanencia).toBe('MEDIA')
  })

  it('si se va oculto sin volver, cuenta lo visible hasta ese momento', () => {
    const { unmount } = renderHook(() => useSenalVista('e1'))
    vi.advanceTimersByTime(70_000)
    visibilidad('hidden')
    vi.advanceTimersByTime(60_000)
    unmount()
    expect(registrar.mock.calls[0][0].permanencia).toBe('LARGA')
  })

  it('mas de 60 s es LARGA y pocos segundos es CORTA', () => {
    const larga = renderHook(() => useSenalVista('e1'))
    vi.advanceTimersByTime(61_000)
    larga.unmount()
    const corta = renderHook(() => useSenalVista('e2'))
    vi.advanceTimersByTime(4_000)
    corta.unmount()
    expect(registrar.mock.calls.map(([s]) => s.permanencia)).toEqual(['LARGA', 'CORTA'])
  })

  it('una visita de menos de un segundo no es una señal (monta y desmonta del modo estricto)', () => {
    const { unmount } = renderHook(() => useSenalVista('e1'))
    vi.advanceTimersByTime(300)
    unmount()
    expect(registrar).not.toHaveBeenCalled()
  })

  it('sin id o inactivo no mide nada', () => {
    renderHook(() => useSenalVista(undefined)).unmount()
    const inactivo = renderHook(() => useSenalVista('e1', { activo: false }))
    vi.advanceTimersByTime(30_000)
    inactivo.unmount()
    expect(registrar).not.toHaveBeenCalled()
  })

  it('al cambiar de evento envia el anterior y mide el nuevo', () => {
    const { rerender, unmount } = renderHook(({ id }) => useSenalVista(id), { initialProps: { id: 'e1' } })
    vi.advanceTimersByTime(12_000)
    rerender({ id: 'e2' })
    expect(registrar).toHaveBeenCalledWith({ tipo: 'VISTA_DETALLE', publicacionId: 'e1', permanencia: 'MEDIA' })
    vi.advanceTimersByTime(2_000)
    unmount()
    expect(registrar).toHaveBeenLastCalledWith({ tipo: 'VISTA_DETALLE', publicacionId: 'e2', permanencia: 'CORTA' })
  })
})

describe('useSenalTarjeta', () => {
  let observadores
  let original

  class FalsoObserver {
    constructor(callback, opciones) {
      this.callback = callback
      this.opciones = opciones
      this.desconectado = false
      observadores.push(this)
    }
    observe() {}
    unobserve() {}
    disconnect() {
      this.desconectado = true
    }
    emitir(ratio, intersecta = ratio > 0) {
      this.callback([{ isIntersecting: intersecta, intersectionRatio: ratio }])
    }
  }

  const montar = (props = {}) =>
    renderHook(() => {
      const ref = useRef(document.createElement('div'))
      useSenalTarjeta(ref, 'e1', props)
    })

  beforeEach(() => {
    vi.useFakeTimers()
    registrar.mockClear()
    observadores = []
    original = window.IntersectionObserver
    window.IntersectionObserver = FalsoObserver
  })
  afterEach(() => {
    if (original === undefined) delete window.IntersectionObserver
    else window.IntersectionObserver = original
    vi.useRealTimers()
  })

  it('al estar 60 % visible durante 3 s envia una sola señal de tarjeta', () => {
    montar()
    expect(observadores[0].opciones.threshold).toContain(0.6)
    observadores[0].emitir(0.7)
    vi.advanceTimersByTime(2_999)
    expect(registrar).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(registrar).toHaveBeenCalledTimes(1)
    expect(registrar).toHaveBeenCalledWith({ tipo: 'VISTA_TARJETA', publicacionId: 'e1' })
    vi.advanceTimersByTime(10_000)
    expect(registrar).toHaveBeenCalledTimes(1)
    expect(observadores[0].desconectado).toBe(true)
  })

  it('si sale antes de 3 s no envia nada', () => {
    montar()
    observadores[0].emitir(0.8)
    vi.advanceTimersByTime(2_000)
    observadores[0].emitir(0.1)
    vi.advanceTimersByTime(10_000)
    expect(registrar).not.toHaveBeenCalled()
  })

  it('menos de 60 % visible no cuenta', () => {
    montar()
    observadores[0].emitir(0.5)
    vi.advanceTimersByTime(10_000)
    expect(registrar).not.toHaveBeenCalled()
  })

  it('al desmontar cancela el conteo', () => {
    const { unmount } = montar()
    observadores[0].emitir(1)
    vi.advanceTimersByTime(1_000)
    unmount()
    vi.advanceTimersByTime(10_000)
    expect(registrar).not.toHaveBeenCalled()
    expect(observadores[0].desconectado).toBe(true)
  })

  it('sin IntersectionObserver no hace nada', () => {
    delete window.IntersectionObserver
    expect(() => montar().unmount()).not.toThrow()
    expect(registrar).not.toHaveBeenCalled()
  })

  it('inactivo no crea el observador', () => {
    montar({ activo: false })
    expect(observadores).toHaveLength(0)
  })
})
