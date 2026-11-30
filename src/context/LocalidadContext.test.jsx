import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { LocalidadProvider } from './LocalidadContext'
import { useLocalidad } from '../hooks/useLocalidad'
import { marcarSesion } from '../utils/sesionPista'

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ localidad: 'MAIPU' }), text: () => Promise.resolve('') })
    )
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('LocalidadProvider', () => {
  it('visita anónima: no pide la localidad del usuario y usa la guardada', async () => {
    localStorage.setItem('localidadSeleccionada', 'GODOY_CRUZ')
    const { result } = renderHook(() => useLocalidad(), { wrapper: LocalidadProvider })
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(fetch).not.toHaveBeenCalled()
    expect(result.current.localidadSeleccionada).toBe('GODOY_CRUZ')
  })

  it('con sesión: toma la localidad del usuario', async () => {
    marcarSesion()
    const { result } = renderHook(() => useLocalidad(), { wrapper: LocalidadProvider })
    await waitFor(() => expect(result.current.localidadSeleccionada).toBe('MAIPU'))
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
