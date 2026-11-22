import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

vi.mock('../services/inicioService', () => ({ secciones: vi.fn() }))

import { secciones } from '../services/inicioService'
import { useSeccionesInicio } from './useSeccionesInicio'

const respuesta = { tipoLugar: 'BOLICHE', secciones: [{ id: 'a' }, { id: 'b' }] }

beforeEach(() => {
  secciones.mockReset()
})

describe('useSeccionesInicio', () => {
  it('hace una sola llamada por tipo y localidad y devuelve las secciones', async () => {
    secciones.mockResolvedValue(respuesta)
    const { result, rerender } = renderHook((p) => useSeccionesInicio(p), { initialProps: { tipoLugar: 'BOLICHE', localidad: 'CAPITAL' } })
    expect(result.current.cargando).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.secciones).toEqual(respuesta.secciones)
    expect(secciones).toHaveBeenCalledTimes(1)
    expect(secciones.mock.calls[0][0]).toEqual({ tipoLugar: 'BOLICHE', localidad: 'CAPITAL' })
    rerender({ tipoLugar: 'BOLICHE', localidad: 'CAPITAL' })
    expect(secciones).toHaveBeenCalledTimes(1)
  })

  it('vuelve a pedir al cambiar el tipo y aborta la petición anterior', async () => {
    secciones.mockResolvedValue(respuesta)
    const { result, rerender } = renderHook((p) => useSeccionesInicio(p), { initialProps: { tipoLugar: 'BOLICHE' } })
    await waitFor(() => expect(secciones).toHaveBeenCalledTimes(1))
    const primera = secciones.mock.calls[0][1].signal
    rerender({ tipoLugar: 'BAR' })
    expect(primera.aborted).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(secciones).toHaveBeenCalledTimes(2)
    expect(secciones.mock.calls[1][0].tipoLugar).toBe('BAR')
  })

  it('con activo=false no llama a la API y no queda cargando', () => {
    const { result } = renderHook(() => useSeccionesInicio({ tipoLugar: 'BAR', activo: false }))
    expect(secciones).not.toHaveBeenCalled()
    expect(result.current).toEqual({ secciones: [], cargando: false })
  })

  it('si falla, no hay error visible: lista vacía', async () => {
    secciones.mockRejectedValue(new Error('caído'))
    const { result } = renderHook(() => useSeccionesInicio({ tipoLugar: 'BAR' }))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.secciones).toEqual([])
  })

  it('sin tipo ni localidad pide el catálogo Todo', async () => {
    secciones.mockResolvedValue({ secciones: [] })
    renderHook(() => useSeccionesInicio({}))
    await waitFor(() => expect(secciones).toHaveBeenCalled())
    expect(secciones.mock.calls[0][0]).toEqual({ tipoLugar: undefined, localidad: undefined })
  })
})
