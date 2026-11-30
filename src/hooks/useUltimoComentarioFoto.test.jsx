import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

vi.mock('../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: { comentarios: vi.fn() },
}))

import { InteraccionesFotoService as S } from '../services/interaccionesFotoService'
import { useUltimoComentarioFoto } from './useUltimoComentarioFoto'

const c = (id, texto) => ({ id, texto, autor: { id: 'a', username: 'ana', nombre: 'Ana' } })

beforeEach(() => {
  S.comentarios.mockReset()
})

describe('useUltimoComentarioFoto', () => {
  it('pide solo el comentario más nuevo de la foto', async () => {
    S.comentarios.mockResolvedValue({ contenido: [c('3', 'último')], siguiente: 'c3', cerrados: false })
    const { result } = renderHook(() => useUltimoComentarioFoto('u1', 'f1'))
    expect(result.current.listo).toBe(false)
    await waitFor(() => expect(result.current.listo).toBe(true))
    expect(result.current.ultimo.texto).toBe('último')
    expect(S.comentarios).toHaveBeenCalledWith('u1', 'f1', { size: 1 })
  })

  it('sin comentarios visibles: listo y sin último', async () => {
    S.comentarios.mockResolvedValue({ contenido: [], siguiente: null, cerrados: false })
    const { result } = renderHook(() => useUltimoComentarioFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.listo).toBe(true))
    expect(result.current.ultimo).toBeNull()
  })

  it('con activo false no consulta', () => {
    renderHook(() => useUltimoComentarioFoto('u1', 'f1', { activo: false }))
    expect(S.comentarios).not.toHaveBeenCalled()
  })

  it('un error deja la vista previa vacía sin romper', async () => {
    S.comentarios.mockRejectedValue(new Error('x'))
    const { result } = renderHook(() => useUltimoComentarioFoto('u1', 'f1'))
    await waitFor(() => expect(result.current.listo).toBe(true))
    expect(result.current.ultimo).toBeNull()
  })

  it('vuelve a pedir al cambiar de foto o de versión', async () => {
    S.comentarios.mockResolvedValue({ contenido: [c('1', 'uno')], siguiente: null, cerrados: false })
    const { result, rerender } = renderHook(({ foto, version }) => useUltimoComentarioFoto('u1', foto, { version }), {
      initialProps: { foto: 'f1', version: 0 },
    })
    await waitFor(() => expect(result.current.listo).toBe(true))
    S.comentarios.mockResolvedValue({ contenido: [c('2', 'dos')], siguiente: null, cerrados: false })
    rerender({ foto: 'f1', version: 1 })
    await waitFor(() => expect(result.current.ultimo?.texto).toBe('dos'))
    rerender({ foto: 'f2', version: 1 })
    await waitFor(() => expect(S.comentarios).toHaveBeenLastCalledWith('u1', 'f2', { size: 1 }))
  })
})
