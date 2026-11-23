import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'

const noMeInteresa = vi.fn()
const deshacerNoMeInteresa = vi.fn()
vi.mock('../services/personalizacionService', () => ({
  PersonalizacionService: {
    noMeInteresa: (...a) => noMeInteresa(...a),
    deshacerNoMeInteresa: (...a) => deshacerNoMeInteresa(...a),
  },
}))

import { useNoMeInteresa } from './useNoMeInteresa'

describe('useNoMeInteresa', () => {
  beforeEach(() => {
    noMeInteresa.mockReset().mockResolvedValue(undefined)
    deshacerNoMeInteresa.mockReset().mockResolvedValue(undefined)
  })

  it('descarta de forma optimista y llama a POST', async () => {
    const { result } = renderHook(() => useNoMeInteresa('e1'))
    expect(result.current.descartado).toBe(false)
    let promesa
    act(() => {
      promesa = result.current.descartar()
    })
    expect(result.current.descartado).toBe(true) // antes de que responda el servidor
    await act(() => promesa)
    expect(noMeInteresa).toHaveBeenCalledWith('e1')
    expect(result.current.descartado).toBe(true)
  })

  it('si el servidor falla vuelve atras y avisa', async () => {
    noMeInteresa.mockRejectedValue(new Error('500'))
    const onError = vi.fn()
    const { result } = renderHook(() => useNoMeInteresa('e1', { onError }))
    let resultado
    await act(async () => {
      resultado = await result.current.descartar()
    })
    expect(resultado).toBe(false)
    expect(result.current.descartado).toBe(false)
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'descartar')
  })

  it('deshacer llama a DELETE y vuelve a mostrar', async () => {
    const { result } = renderHook(() => useNoMeInteresa('e1'))
    await act(() => result.current.descartar())
    let promesa
    act(() => {
      promesa = result.current.deshacer()
    })
    expect(result.current.descartado).toBe(false)
    await act(() => promesa)
    expect(deshacerNoMeInteresa).toHaveBeenCalledWith('e1')
    expect(result.current.descartado).toBe(false)
  })

  it('si deshacer falla el evento sigue descartado', async () => {
    deshacerNoMeInteresa.mockRejectedValue(new Error('500'))
    const onError = vi.fn()
    const { result } = renderHook(() => useNoMeInteresa('e1', { onError }))
    await act(() => result.current.descartar())
    await act(() => result.current.deshacer())
    expect(result.current.descartado).toBe(true)
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'deshacer')
  })

  it('no manda dos pedidos a la vez', async () => {
    let resolver
    noMeInteresa.mockReturnValue(new Promise((r) => (resolver = r)))
    const { result } = renderHook(() => useNoMeInteresa('e1'))
    act(() => {
      result.current.descartar()
      result.current.descartar()
    })
    expect(noMeInteresa).toHaveBeenCalledTimes(1)
    await act(async () => resolver())
  })
})
