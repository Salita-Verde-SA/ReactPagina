import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/chatService', () => ({ chatService: { listar: vi.fn() } }))

import { chatService } from '../services/chatService'
import { EVENTO_SALIO_GRUPO } from '../utils/eventosChat'
import { useConversaciones } from './useConversaciones'

beforeEach(() => {
  vi.useFakeTimers()
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
  chatService.listar.mockReset().mockResolvedValue({ contenido: [{ id: 'a' }, { id: 'g1', tipo: 'GRUPO' }, { id: 'g2', tipo: 'GRUPO' }] })
})
afterEach(() => vi.useRealTimers())

describe('useConversaciones: salir de un grupo', () => {
  it('quita al instante el grupo del que se salió, sin tocar el resto', async () => {
    const { result } = renderHook(() => useConversaciones(true))
    await act(async () => {})
    act(() => {
      window.dispatchEvent(new CustomEvent(EVENTO_SALIO_GRUPO, { detail: { id: 'g1' } }))
    })
    expect(result.current.conversaciones.map((c) => c.id)).toEqual(['a', 'g2'])
  })

  it('ignora un evento sin id y deja de oír al desmontar', async () => {
    const { result, unmount } = renderHook(() => useConversaciones(true))
    await act(async () => {})
    act(() => {
      window.dispatchEvent(new CustomEvent(EVENTO_SALIO_GRUPO, { detail: {} }))
    })
    expect(result.current.conversaciones).toHaveLength(3)
    unmount()
    expect(() => window.dispatchEvent(new CustomEvent(EVENTO_SALIO_GRUPO, { detail: { id: 'a' } }))).not.toThrow()
  })
})
