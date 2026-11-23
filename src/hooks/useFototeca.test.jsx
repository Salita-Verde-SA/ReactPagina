import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'

vi.mock('../services/fototecaService', () => ({
  FototecaService: { mia: vi.fn(), deUsuario: vi.fn() },
}))

import { FototecaService } from '../services/fototecaService'
import { useFototeca } from './useFototeca'

const foto = (id) => ({ id, url: `/api/usuarios/u1/fototeca/fotos/${id}`, ancho: 5, alto: 5, leyenda: null })

beforeEach(() => {
  Object.values(FototecaService).forEach((fn) => fn.mockReset())
})

describe('useFototeca', () => {
  it('propia: pide /me/fototeca y expone título, cantidad, máximo y fotos', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Mis fotitos', cantidad: 2, maximo: 30, fotos: [foto('a'), foto('b')] })
    const { result } = renderHook(() => useFototeca('u1', { propia: true }))
    expect(result.current.cargando).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(FototecaService.deUsuario).not.toHaveBeenCalled()
    expect(result.current.titulo).toBe('Mis fotitos')
    expect(result.current.cantidad).toBe(2)
    expect(result.current.maximo).toBe(30)
    expect(result.current.fotos.map((f) => f.id)).toEqual(['a', 'b'])
  })

  it('ajena: pide la página de la persona con tamaño 30', async () => {
    FototecaService.deUsuario.mockResolvedValue({ contenido: [foto('x')], totalElementos: 1 })
    const { result } = renderHook(() => useFototeca('u9', { propia: false }))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(FototecaService.deUsuario).toHaveBeenCalledWith('u9', { size: 30 })
    expect(FototecaService.mia).not.toHaveBeenCalled()
    expect(result.current.fotos.map((f) => f.id)).toEqual(['x'])
    expect(result.current.cantidad).toBe(1)
  })

  it('403 es estado "prohibido" y 404 "noEncontrado", sin tratarlo como error', async () => {
    FototecaService.deUsuario.mockRejectedValueOnce(Object.assign(new Error('no'), { status: 403 }))
    const a = renderHook(() => useFototeca('u9', { propia: false }))
    await waitFor(() => expect(a.result.current.cargando).toBe(false))
    expect(a.result.current.estado).toBe('prohibido')
    expect(a.result.current.error).toBeNull()
    expect(a.result.current.fotos).toEqual([])

    FototecaService.deUsuario.mockRejectedValueOnce(Object.assign(new Error('no'), { status: 404 }))
    const b = renderHook(() => useFototeca('u8', { propia: false }))
    await waitFor(() => expect(b.result.current.cargando).toBe(false))
    expect(b.result.current.estado).toBe('noEncontrado')
  })

  it('otros errores quedan en `error`', async () => {
    FototecaService.mia.mockRejectedValue(Object.assign(new Error('boom'), { status: 500 }))
    const { result } = renderHook(() => useFototeca('u1', { propia: true }))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.error?.status).toBe(500)
    expect(result.current.estado).toBe('error')
  })

  it('recargar vuelve a pedir sin pasar por el esqueleto', async () => {
    FototecaService.mia.mockResolvedValueOnce({ titulo: 'F', cantidad: 1, maximo: 30, fotos: [foto('a')] })
    const { result } = renderHook(() => useFototeca('u1', { propia: true }))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    FototecaService.mia.mockResolvedValueOnce({ titulo: 'F', cantidad: 2, maximo: 30, fotos: [foto('a'), foto('b')] })
    await act(async () => {
      await result.current.recargar()
    })
    expect(result.current.cargando).toBe(false)
    expect(result.current.fotos).toHaveLength(2)
  })

  it('con activo en false no consulta nada y usa las fotos iniciales', async () => {
    const { result } = renderHook(() => useFototeca('u1', { propia: false, activo: false, iniciales: [foto('z')] }))
    expect(result.current.cargando).toBe(false)
    expect(result.current.fotos.map((f) => f.id)).toEqual(['z'])
    expect(FototecaService.deUsuario).not.toHaveBeenCalled()
  })

  it('con fotos iniciales las muestra mientras carga la lista completa', async () => {
    let resolver
    FototecaService.deUsuario.mockReturnValue(new Promise((r) => { resolver = r }))
    const { result } = renderHook(() => useFototeca('u9', { propia: false, iniciales: [foto('i1')] }))
    expect(result.current.fotos.map((f) => f.id)).toEqual(['i1'])
    expect(result.current.cargando).toBe(false)
    await act(async () => resolver({ contenido: [foto('i1'), foto('i2')], totalElementos: 2 }))
    expect(result.current.fotos).toHaveLength(2)
  })
})
