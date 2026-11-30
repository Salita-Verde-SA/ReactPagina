import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'

vi.mock('../services/borradoresService', () => ({ BorradoresService: { listar: vi.fn() } }))

import { BorradoresService } from '../services/borradoresService'
import { useBorradores } from './useBorradores'

const b = (id) => ({ id, estado: {}, imagen: `/api/x/${id}/imagen?v=1`, miniatura: null })

beforeEach(() => {
  BorradoresService.listar.mockReset().mockResolvedValue({ borradores: [b('a'), b('b')], maximo: 20 })
})

describe('useBorradores', () => {
  it('carga la lista propia y el maximo', async () => {
    const { result } = renderHook(() => useBorradores())
    expect(result.current.cargando).toBe(true)
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.borradores.map((x) => x.id)).toEqual(['a', 'b'])
    expect(result.current.maximo).toBe(20)
    expect(result.current.error).toBeNull()
  })

  it('con activo: false nunca consulta (perfiles ajenos)', async () => {
    const { result } = renderHook(() => useBorradores({ activo: false }))
    expect(result.current.cargando).toBe(false)
    expect(result.current.borradores).toEqual([])
    await act(async () => {})
    expect(BorradoresService.listar).not.toHaveBeenCalled()
  })

  it('un error deja la lista vacia y lo expone', async () => {
    BorradoresService.listar.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    const { result } = renderHook(() => useBorradores())
    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.borradores).toEqual([])
    expect(result.current.error).toMatchObject({ status: 500 })
  })

  it('recargar vuelve a pedir y actualiza sin volver al esqueleto', async () => {
    const { result } = renderHook(() => useBorradores())
    await waitFor(() => expect(result.current.cargando).toBe(false))
    BorradoresService.listar.mockResolvedValue({ borradores: [b('c')], maximo: 20 })
    await act(async () => {
      await result.current.recargar()
    })
    expect(result.current.borradores.map((x) => x.id)).toEqual(['c'])
    expect(result.current.cargando).toBe(false)
  })

  it('una respuesta tardia de una consulta vieja no pisa a la nueva', async () => {
    let soltarVieja
    BorradoresService.listar.mockReturnValueOnce(new Promise((r) => { soltarVieja = r }))
    const { result } = renderHook(() => useBorradores())
    BorradoresService.listar.mockResolvedValue({ borradores: [b('nueva')], maximo: 20 })
    await act(async () => {
      await result.current.recargar()
    })
    await act(async () => {
      soltarVieja({ borradores: [b('vieja')], maximo: 20 })
    })
    expect(result.current.borradores.map((x) => x.id)).toEqual(['nueva'])
  })
})
