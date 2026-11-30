import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

vi.mock('../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: { comentarios: vi.fn(), comentar: vi.fn(), borrarComentario: vi.fn() },
}))

import { InteraccionesFotoService as S } from '../services/interaccionesFotoService'
import { useComentariosFoto } from './useComentariosFoto'

const c = (id, texto = id, extra = {}) => ({
  id,
  texto,
  creado: '2026-11-30T12:00:00Z',
  autor: { id: 'a', nombre: 'Ana', username: 'ana' },
  propio: false,
  puedeBorrar: false,
  ...extra,
})

beforeEach(() => {
  Object.values(S).forEach((fn) => fn.mockReset())
  S.comentarios.mockResolvedValue({ contenido: [c('3'), c('2'), c('1')], siguiente: null, cerrados: false })
})

describe('useComentariosFoto', () => {
  it('carga la primera página y la muestra en orden de lectura (el más viejo arriba)', async () => {
    const { result } = renderHook(() => useComentariosFoto('u1', 'f1'))
    expect(result.current.cargando).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.items.map((x) => x.id)).toEqual(['1', '2', '3'])
    expect(result.current.hayAnteriores).toBe(false)
    expect(S.comentarios).toHaveBeenCalledWith('u1', 'f1', { size: 20 })
  })

  it('con activo false no consulta', () => {
    renderHook(() => useComentariosFoto('u1', 'f1', { activo: false }))
    expect(S.comentarios).not.toHaveBeenCalled()
  })

  it('"Ver anteriores" pide con el cursor y antepone los más viejos', async () => {
    S.comentarios.mockResolvedValueOnce({ contenido: [c('6'), c('5')], siguiente: 'c5', cerrados: false })
    S.comentarios.mockResolvedValueOnce({ contenido: [c('4'), c('3')], siguiente: null, cerrados: false })
    const { result } = renderHook(() => useComentariosFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.hayAnteriores).toBe(true))
    await act(async () => {
      await result.current.verAnteriores()
    })
    expect(S.comentarios).toHaveBeenLastCalledWith('u1', 'f1', { size: 20, antesDe: 'c5' })
    expect(result.current.items.map((x) => x.id)).toEqual(['3', '4', '5', '6'])
    expect(result.current.hayAnteriores).toBe(false)
  })

  it('publicar agrega el comentario al final', async () => {
    const { result } = renderHook(() => useComentariosFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    S.comentar.mockResolvedValue(c('9', 'nuevo', { propio: true, puedeBorrar: true }))
    await act(async () => {
      await result.current.publicar('nuevo')
    })
    expect(S.comentar).toHaveBeenCalledWith('u1', 'f1', 'nuevo')
    expect(result.current.items.at(-1).id).toBe('9')
  })

  it('si el servidor dice que están cerrados (409) lo refleja y propaga el error', async () => {
    const { result } = renderHook(() => useComentariosFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    S.comentar.mockRejectedValue({ status: 409 })
    await act(async () => {
      await expect(result.current.publicar('x')).rejects.toMatchObject({ status: 409 })
    })
    expect(result.current.cerrados).toBe(true)
  })

  it('el 429 se propaga sin cambiar la lista', async () => {
    const { result } = renderHook(() => useComentariosFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    S.comentar.mockRejectedValue({ status: 429 })
    await act(async () => {
      await expect(result.current.publicar('x')).rejects.toMatchObject({ status: 429 })
    })
    expect(result.current.items).toHaveLength(3)
  })

  it('borrar saca el comentario al instante y vuelve a ponerlo si falla', async () => {
    const { result } = renderHook(() => useComentariosFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    S.borrarComentario.mockRejectedValue(new Error('x'))
    let ok
    await act(async () => {
      ok = await result.current.borrar('2')
    })
    expect(ok).toBe(false)
    expect(result.current.items.map((x) => x.id)).toEqual(['1', '2', '3'])

    S.borrarComentario.mockResolvedValue(null)
    await act(async () => {
      ok = await result.current.borrar('2')
    })
    expect(ok).toBe(true)
    expect(result.current.items.map((x) => x.id)).toEqual(['1', '3'])
    expect(S.borrarComentario).toHaveBeenLastCalledWith('u1', 'f1', '2')
  })

  it('los cerrados para un tercero llegan sin comentarios y con la marca', async () => {
    S.comentarios.mockResolvedValue({ contenido: [], siguiente: null, cerrados: true })
    const { result } = renderHook(() => useComentariosFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.cerrados).toBe(true)
    expect(result.current.items).toEqual([])
  })

  it('un error de carga queda en error y reintentar vuelve a pedir; un 404 es no disponible', async () => {
    S.comentarios.mockRejectedValueOnce(new Error('x'))
    const { result } = renderHook(() => useComentariosFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.error).toBeTruthy())
    await act(async () => {
      result.current.reintentar()
    })
    await waitFor(() => expect(result.current.items).toHaveLength(3))
    expect(result.current.error).toBeNull()

    S.comentarios.mockRejectedValue({ status: 404 })
    const otra = renderHook(() => useComentariosFoto('u1', 'f2'))
    await waitFor(() => expect(otra.result.current.noDisponible).toBe(true))
  })

  it('al cambiar de foto reinicia la lista', async () => {
    const { result, rerender } = renderHook(({ foto }) => useComentariosFoto('u1', foto), { initialProps: { foto: 'f1' } })
    await waitFor(() => expect(result.current.items).toHaveLength(3))
    S.comentarios.mockResolvedValue({ contenido: [c('z')], siguiente: null, cerrados: false })
    rerender({ foto: 'f2' })
    await waitFor(() => expect(result.current.items.map((x) => x.id)).toEqual(['z']))
  })
})
