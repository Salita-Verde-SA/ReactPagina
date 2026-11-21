import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../services/UserService', () => ({
  UserService: { relacion: vi.fn(), seguir: vi.fn(), dejarDeSeguir: vi.fn(), aceptar: vi.fn(), rechazar: vi.fn() },
}))

import { UserService } from '../services/UserService'
import { useRelacion } from './useRelacion'

const base = { siguiendo: false, solicitado: false, teSigue: false, mutuo: false, privada: false, solicitudRecibidaId: null }

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
})

describe('useRelacion', () => {
  it('con relación inicial no consulta; sin ella la pide al servidor', async () => {
    const { result } = renderHook(() => useRelacion('u2', { inicial: base }))
    expect(result.current.relacion).toEqual(base)
    expect(UserService.relacion).not.toHaveBeenCalled()

    UserService.relacion.mockResolvedValue({ ...base, siguiendo: true })
    const { result: r2 } = renderHook(() => useRelacion('u3'))
    await waitFor(() => expect(r2.current.relacion?.siguiendo).toBe(true))
    expect(UserService.relacion).toHaveBeenCalledWith('u3')
  })

  it('seguir a una cuenta pública es optimista: cambia al instante y suma 1 seguidor', async () => {
    let resolver
    UserService.seguir.mockReturnValue(new Promise((r) => { resolver = r }))
    const { result } = renderHook(() => useRelacion('u2', { inicial: base }))

    act(() => { result.current.seguir() })
    expect(result.current.relacion.siguiendo).toBe(true)
    expect(result.current.cargando).toBe(true)
    expect(result.current.deltaSeguidores).toBe(1)

    await act(async () => { resolver({ estado: 'SIGUIENDO' }) })
    expect(result.current.cargando).toBe(false)
    expect(result.current.relacion.siguiendo).toBe(true)
    expect(result.current.deltaSeguidores).toBe(1)
  })

  it('seguir a una cuenta privada pasa a Solicitado sin sumar seguidores', async () => {
    UserService.seguir.mockResolvedValue({ estado: 'SOLICITADO' })
    const { result } = renderHook(() => useRelacion('u2', { inicial: { ...base, privada: true } }))
    await act(async () => { await result.current.seguir() })
    expect(result.current.relacion).toMatchObject({ solicitado: true, siguiendo: false })
    expect(result.current.deltaSeguidores).toBe(0)
  })

  it('la respuesta del servidor gana sobre lo esperado (la cuenta se volvió privada)', async () => {
    UserService.seguir.mockResolvedValue({ estado: 'SOLICITADO' })
    const { result } = renderHook(() => useRelacion('u2', { inicial: base })) // el cliente cree que es pública
    await act(async () => { await result.current.seguir() })
    expect(result.current.relacion).toMatchObject({ solicitado: true, siguiendo: false })
    expect(result.current.deltaSeguidores).toBe(0)
  })

  it('ante un error vuelve al estado anterior, revierte los contadores y avisa', async () => {
    const error = new Error('Demasiadas solicitudes')
    UserService.seguir.mockRejectedValue(error)
    const onError = vi.fn()
    const { result } = renderHook(() => useRelacion('u2', { inicial: base, onError }))

    await act(async () => { await result.current.seguir() })

    expect(result.current.relacion).toEqual(base)
    expect(result.current.deltaSeguidores).toBe(0)
    expect(result.current.cargando).toBe(false)
    expect(onError).toHaveBeenCalledWith(error, 'seguir')
  })

  it('ignora los clics mientras hay una petición en vuelo', async () => {
    let resolver
    UserService.seguir.mockReturnValue(new Promise((r) => { resolver = r }))
    const { result } = renderHook(() => useRelacion('u2', { inicial: base }))

    act(() => { result.current.seguir() })
    act(() => { result.current.seguir() })
    act(() => { result.current.dejarDeSeguir() })
    await act(async () => { resolver({ estado: 'SIGUIENDO' }) })

    expect(UserService.seguir).toHaveBeenCalledTimes(1)
    expect(UserService.dejarDeSeguir).not.toHaveBeenCalled()
  })

  it('dejar de seguir resta 1 seguidor y cancelar una solicitud no resta nada', async () => {
    UserService.dejarDeSeguir.mockResolvedValue({ estado: 'NINGUNO' })
    const { result } = renderHook(() => useRelacion('u2', { inicial: { ...base, siguiendo: true } }))
    await act(async () => { await result.current.dejarDeSeguir() })
    expect(result.current.relacion.siguiendo).toBe(false)
    expect(result.current.deltaSeguidores).toBe(-1)

    const { result: r2 } = renderHook(() => useRelacion('u3', { inicial: { ...base, solicitado: true } }))
    await act(async () => { await r2.current.dejarDeSeguir() })
    expect(r2.current.relacion.solicitado).toBe(false)
    expect(r2.current.deltaSeguidores).toBe(0)
  })

  it('error al dejar de seguir restaura siguiendo y el contador', async () => {
    UserService.dejarDeSeguir.mockRejectedValue(new Error('x'))
    const { result } = renderHook(() => useRelacion('u2', { inicial: { ...base, siguiendo: true } }))
    await act(async () => { await result.current.dejarDeSeguir() })
    expect(result.current.relacion.siguiendo).toBe(true)
    expect(result.current.deltaSeguidores).toBe(0)
  })

  it('aceptar la solicitud recibida limpia solicitudRecibidaId y marca que me sigue', async () => {
    UserService.aceptar.mockResolvedValue({})
    const { result } = renderHook(() => useRelacion('u2', { inicial: { ...base, solicitudRecibidaId: 's1' } }))
    await act(async () => { await result.current.aceptar() })
    expect(UserService.aceptar).toHaveBeenCalledWith('s1')
    expect(result.current.relacion).toMatchObject({ solicitudRecibidaId: null, teSigue: true })
  })

  it('rechazar la solicitud recibida la limpia', async () => {
    UserService.rechazar.mockResolvedValue({})
    const { result } = renderHook(() => useRelacion('u2', { inicial: { ...base, solicitudRecibidaId: 's1' } }))
    await act(async () => { await result.current.rechazar() })
    expect(UserService.rechazar).toHaveBeenCalledWith('s1')
    expect(result.current.relacion.solicitudRecibidaId).toBeNull()
    expect(result.current.relacion.teSigue).toBe(false)
  })

  it('error al aceptar restaura la solicitud', async () => {
    UserService.aceptar.mockRejectedValue(new Error('409'))
    const { result } = renderHook(() => useRelacion('u2', { inicial: { ...base, solicitudRecibidaId: 's1' } }))
    await act(async () => { await result.current.aceptar() })
    expect(result.current.relacion.solicitudRecibidaId).toBe('s1')
  })
})
