import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: {
    interacciones: vi.fn(),
    darMeGusta: vi.fn(),
    quitarMeGusta: vi.fn(),
    cerrarComentarios: vi.fn(),
  },
}))

import { InteraccionesFotoService as S } from '../services/interaccionesFotoService'
import { useInteraccionesFoto } from './useInteraccionesFoto'
import { useMeGustaFoto } from './useMeGustaFoto'

const vacio = { muestra: [], cantidad: 0 }
const estado = (extra = {}) => ({ meGusta: false, comentariosCerrados: false, amigosMeGusta: vacio, ...extra })

beforeEach(() => {
  Object.values(S).forEach((fn) => fn.mockReset())
  S.interacciones.mockResolvedValue(estado())
})

describe('useInteraccionesFoto', () => {
  it('pide el estado una vez por foto y lo cachea por id', async () => {
    const { result, rerender } = renderHook(({ foto }) => useInteraccionesFoto('u1', foto), { initialProps: { foto: 'f1' } })
    expect(result.current.estado).toBe('cargando')
    await waitFor(() => expect(result.current.estado).toBe('ok'))
    expect(S.interacciones).toHaveBeenCalledTimes(1)

    rerender({ foto: 'f2' })
    await waitFor(() => expect(S.interacciones).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(result.current.estado).toBe('ok'))

    rerender({ foto: 'f1' })
    expect(result.current.estado).toBe('ok')
    expect(S.interacciones).toHaveBeenCalledTimes(2)
  })

  it('con activo false no consulta nada', () => {
    const { result } = renderHook(() => useInteraccionesFoto('u1', 'f1', { activo: false }))
    expect(result.current.estado).toBe('inactivo')
    expect(S.interacciones).not.toHaveBeenCalled()
  })

  it('un 404 o 403 deja la foto como no disponible', async () => {
    S.interacciones.mockRejectedValue({ status: 404 })
    const { result } = renderHook(() => useInteraccionesFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.estado).toBe('noDisponible'))

    S.interacciones.mockRejectedValue({ status: 403 })
    const otra = renderHook(() => useInteraccionesFoto('u1', 'f9'))
    await waitFor(() => expect(otra.result.current.estado).toBe('noDisponible'))
  })

  it('otro error es un error recuperable con reintentar', async () => {
    S.interacciones.mockRejectedValueOnce(new Error('x'))
    const { result } = renderHook(() => useInteraccionesFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.estado).toBe('error'))
    S.interacciones.mockResolvedValue(estado({ meGusta: true }))
    await act(async () => {
      result.current.reintentar()
    })
    await waitFor(() => expect(result.current.estado).toBe('ok'))
    expect(result.current.datos.meGusta).toBe(true)
  })

  it('parchar actualiza el estado y la caché (volver a la foto lo conserva)', async () => {
    const { result, rerender } = renderHook(({ foto }) => useInteraccionesFoto('u1', foto), { initialProps: { foto: 'f1' } })
    await waitFor(() => expect(result.current.estado).toBe('ok'))
    act(() => result.current.parchar((d) => ({ ...d, comentariosCerrados: true })))
    expect(result.current.datos.comentariosCerrados).toBe(true)
    rerender({ foto: 'f2' })
    await waitFor(() => expect(result.current.estado).toBe('ok'))
    rerender({ foto: 'f1' })
    expect(result.current.datos.comentariosCerrados).toBe(true)
  })

  it('cerrarComentarios cambia el estado y vuelve atrás si falla', async () => {
    const { result } = renderHook(() => useInteraccionesFoto('u1', 'f1', { propia: true }))
    await waitFor(() => expect(result.current.estado).toBe('ok'))
    S.cerrarComentarios.mockResolvedValue({ comentariosCerrados: true })
    await act(async () => {
      await result.current.cerrarComentarios(true)
    })
    expect(S.cerrarComentarios).toHaveBeenCalledWith('f1', true)
    expect(result.current.datos.comentariosCerrados).toBe(true)

    S.cerrarComentarios.mockRejectedValue(new Error('x'))
    let ok
    await act(async () => {
      ok = await result.current.cerrarComentarios(false)
    })
    expect(ok).toBe(false)
    expect(result.current.datos.comentariosCerrados).toBe(true)
  })
})

describe('useMeGustaFoto', () => {
  const montar = async (extra = {}) => {
    S.interacciones.mockResolvedValue(estado(extra))
    const onError = vi.fn()
    const onNoDisponible = vi.fn()
    const r = renderHook(() => {
      const base = useInteraccionesFoto('u1', 'f1')
      const like = useMeGustaFoto({ duenioId: 'u1', fotoId: 'f1', datos: base.datos, parchar: base.parchar, onError, onNoDisponible })
      return { base, like }
    })
    await waitFor(() => expect(r.result.current.base.estado).toBe('ok'))
    return { ...r, onError, onNoDisponible }
  }

  it('dar me gusta es optimista y adopta la respuesta', async () => {
    const { result } = await montar()
    let resolver
    S.darMeGusta.mockReturnValue(new Promise((r) => { resolver = r }))
    act(() => {
      result.current.like.alternar()
    })
    expect(result.current.like.meGusta).toBe(true)
    await act(async () => {
      resolver({ meGusta: true })
    })
    expect(result.current.like.meGusta).toBe(true)
    expect(S.darMeGusta).toHaveBeenCalledWith('u1', 'f1')
  })

  it('con error vuelve al estado anterior y avisa', async () => {
    const { result, onError } = await montar()
    S.darMeGusta.mockRejectedValue(Object.assign(new Error('boom'), { status: 500 }))
    await act(async () => {
      await result.current.like.alternar()
    })
    expect(result.current.like.meGusta).toBe(false)
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'dar')
  })

  it('el conteo se mueve para el dueño y para un tercero (lo ven todos)', async () => {
    const dueno = await montar({ meGusta: true, meGustaCantidad: 1 })
    S.quitarMeGusta.mockResolvedValue({ meGusta: false, cantidad: 0 })
    await act(async () => {
      await dueno.result.current.like.alternar()
    })
    expect(dueno.result.current.like.meGusta).toBe(false)
    expect(dueno.result.current.like.cantidad).toBe(0)

    const tercero = await montar({ meGusta: false, meGustaCantidad: 24 })
    S.darMeGusta.mockResolvedValue({ meGusta: true, cantidad: 25 })
    await act(async () => {
      await tercero.result.current.like.alternar()
    })
    expect(tercero.result.current.like.cantidad).toBe(25)
  })

  it('el conteo optimista del dueño nunca baja de cero', async () => {
    const { result } = await montar({ meGusta: true, meGustaCantidad: 0 })
    S.quitarMeGusta.mockReturnValue(new Promise(() => {}))
    act(() => {
      result.current.like.alternar()
    })
    expect(result.current.like.cantidad).toBe(0)
  })

  it('un 404 o 403 avisa que la foto ya no está disponible', async () => {
    const { result, onNoDisponible, onError } = await montar()
    S.darMeGusta.mockRejectedValue({ status: 404 })
    await act(async () => {
      await result.current.like.alternar()
    })
    expect(onNoDisponible).toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
    expect(result.current.like.meGusta).toBe(false)
  })

  it('ignora toques repetidos mientras hay uno en vuelo', async () => {
    const { result } = await montar()
    S.darMeGusta.mockReturnValue(new Promise(() => {}))
    act(() => {
      result.current.like.alternar()
    })
    act(() => {
      result.current.like.alternar()
    })
    expect(S.darMeGusta).toHaveBeenCalledTimes(1)
    expect(S.quitarMeGusta).not.toHaveBeenCalled()
  })
})
