import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../services/perfilSeccionesService', () => ({
  PerfilSeccionesService: { secciones: vi.fn() },
}))

import { PerfilSeccionesService } from '../services/perfilSeccionesService'
import { useSeccionesPerfil } from './useSeccionesPerfil'

beforeEach(() => {
  PerfilSeccionesService.secciones.mockReset()
})

describe('useSeccionesPerfil', () => {
  it('hace una sola llamada y expone las secciones', async () => {
    PerfilSeccionesService.secciones.mockResolvedValue({ secciones: [{ tipo: 'FUI' }] })
    const { result } = renderHook(() => useSeccionesPerfil('u1'))
    expect(result.current.cargando).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.secciones).toEqual([{ tipo: 'FUI' }])
    expect(PerfilSeccionesService.secciones).toHaveBeenCalledTimes(1)
  })

  it('recargar vuelve a pedir sin pasar por el esqueleto', async () => {
    PerfilSeccionesService.secciones.mockResolvedValueOnce({ secciones: [{ tipo: 'FUI' }] })
    PerfilSeccionesService.secciones.mockResolvedValueOnce({ secciones: [{ tipo: 'PROXIMAS' }, { tipo: 'FUI' }] })
    const { result } = renderHook(() => useSeccionesPerfil('u1'))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    await act(async () => {
      await result.current.recargar()
    })
    expect(result.current.secciones).toHaveLength(2)
    expect(result.current.cargando).toBe(false)
    expect(PerfilSeccionesService.secciones).toHaveBeenCalledTimes(2)
  })

  it('un 403 marca prohibido y no es un error genérico', async () => {
    PerfilSeccionesService.secciones.mockRejectedValue(Object.assign(new Error('x'), { status: 403 }))
    const { result } = renderHook(() => useSeccionesPerfil('u1'))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.prohibido).toBe(true)
    expect(result.current.error).toBeNull()
    expect(result.current.secciones).toEqual([])
  })

  it('otro error queda en error y con activo:false no pide nada', async () => {
    PerfilSeccionesService.secciones.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    const { result } = renderHook(() => useSeccionesPerfil('u1'))
    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current.prohibido).toBe(false)

    PerfilSeccionesService.secciones.mockClear()
    renderHook(() => useSeccionesPerfil('u1', { activo: false }))
    expect(PerfilSeccionesService.secciones).not.toHaveBeenCalled()
  })

  it('al cambiar de persona vuelve a pedir', async () => {
    PerfilSeccionesService.secciones.mockResolvedValue({ secciones: [] })
    const { rerender } = renderHook(({ id }) => useSeccionesPerfil(id), { initialProps: { id: 'u1' } })
    await waitFor(() => expect(PerfilSeccionesService.secciones).toHaveBeenCalledTimes(1))
    rerender({ id: 'u2' })
    await waitFor(() => expect(PerfilSeccionesService.secciones).toHaveBeenCalledTimes(2))
  })
})
