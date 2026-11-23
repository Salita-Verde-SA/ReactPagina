import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

vi.mock('../services/chatService', () => ({
  chatService: { mensajes: vi.fn(), enviar: vi.fn(), marcarLeidos: vi.fn(), escribiendo: vi.fn(), eliminar: vi.fn() },
}))

import { chatService } from '../services/chatService'
import { useMensajes } from './useMensajes'

const msg = (id, autorId) => ({ id, autorId, texto: id, creado: '2026-11-22T12:00:00Z' })
const grupo = { nombre: 'Previa', tieneFoto: false, cantidadMiembros: 3, avatares: [], soyAdmin: false }

beforeEach(() => {
  vi.useFakeTimers()
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
  chatService.mensajes.mockReset()
  chatService.marcarLeidos.mockReset().mockResolvedValue(0)
  chatService.escribiendo.mockReset().mockResolvedValue(undefined)
})
afterEach(() => vi.useRealTimers())

const montar = (id = 'g1') => renderHook(({ id: i }) => useMensajes(i, 'yo'), { initialProps: { id } })

describe('useMensajes en grupos', () => {
  it('expone vistoPor, escribiendo y grupo de la respuesta', async () => {
    chatService.mensajes.mockResolvedValue({
      mensajes: [msg('1', 'yo')],
      hayMas: false,
      vistoHastaId: null,
      soloLectura: false,
      vistoPor: { mensajeId: '1', cantidad: 2 },
      escribiendo: [{ id: 'b', nombre: 'Beto' }],
      grupo,
    })
    const { result } = montar()
    await act(async () => {})
    expect(result.current.vistoPor).toEqual({ mensajeId: '1', cantidad: 2 })
    expect(result.current.escribiendo).toEqual([{ id: 'b', nombre: 'Beto' }])
    expect(result.current.grupo).toEqual(grupo)
  })

  it('en un 1:1 los campos de grupo quedan vacíos y el sondeo los actualiza', async () => {
    chatService.mensajes.mockResolvedValueOnce({ mensajes: [msg('1', 'b')], hayMas: false, vistoHastaId: null, soloLectura: false })
    const { result } = montar('c1')
    await act(async () => {})
    expect(result.current.vistoPor).toBeNull()
    expect(result.current.escribiendo).toEqual([])
    expect(result.current.grupo).toBeNull()
    chatService.mensajes.mockResolvedValue({ mensajes: [], vistoPor: { mensajeId: '1', cantidad: 1 }, escribiendo: [{ id: 'x', nombre: 'Xi' }], grupo })
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(result.current.vistoPor.cantidad).toBe(1)
    expect(result.current.escribiendo).toHaveLength(1)
  })

  it('un 404 del sondeo (te quitaron o saliste) deja el hilo en error 404', async () => {
    chatService.mensajes.mockResolvedValueOnce({ mensajes: [msg('1', 'b')], hayMas: false, vistoHastaId: null, soloLectura: false, grupo })
    const { result } = montar()
    await act(async () => {})
    const error = Object.assign(new Error('no'), { status: 404 })
    chatService.mensajes.mockRejectedValue(error)
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(result.current.error).toBe(error)
  })

  it('otro error del sondeo se ignora y se reintenta', async () => {
    chatService.mensajes.mockResolvedValueOnce({ mensajes: [msg('1', 'b')], hayMas: false, vistoHastaId: null, soloLectura: false })
    const { result } = montar()
    await act(async () => {})
    chatService.mensajes.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(result.current.error).toBeNull()
  })
})
