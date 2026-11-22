import { describe, it, expect } from 'vitest'
import { aplicarEliminados, aLapida, puedeEliminarParaTodos } from './borradoMensajes'

const ahora = Date.parse('2026-11-22T12:03:00Z')
const propio = (extra = {}) => ({
  id: 'm1',
  autorId: 'yo',
  texto: 'hola',
  eliminado: false,
  borrableHasta: '2026-11-22T12:05:00Z',
  ...extra,
})

describe('puedeEliminarParaTodos', () => {
  it('permite un mensaje propio vigente según la hora del servidor', () => {
    expect(puedeEliminarParaTodos(propio(), 'yo', ahora)).toBe(true)
  })

  it('el límite exacto (borrableHasta) todavía permite y un milisegundo después no', () => {
    const limite = Date.parse('2026-11-22T12:05:00Z')
    expect(puedeEliminarParaTodos(propio(), 'yo', limite)).toBe(true)
    expect(puedeEliminarParaTodos(propio(), 'yo', limite + 1)).toBe(false)
  })

  it('no permite uno propio vencido', () => {
    expect(puedeEliminarParaTodos(propio(), 'yo', Date.parse('2026-11-22T12:06:00Z'))).toBe(false)
  })

  it('no permite uno ajeno, una lápida ni uno sin borrableHasta', () => {
    expect(puedeEliminarParaTodos(propio({ autorId: 'otro' }), 'yo', ahora)).toBe(false)
    expect(puedeEliminarParaTodos(propio({ eliminado: true, texto: null }), 'yo', ahora)).toBe(false)
    expect(puedeEliminarParaTodos(propio({ borrableHasta: null }), 'yo', ahora)).toBe(false)
    expect(puedeEliminarParaTodos(null, 'yo', ahora)).toBe(false)
  })
})

describe('aLapida', () => {
  it('quita el texto y la ventana y marca eliminado sin mutar el original', () => {
    const original = propio()
    const lapida = aLapida(original)
    expect(lapida).toMatchObject({ id: 'm1', autorId: 'yo', eliminado: true, texto: null, borrableHasta: null })
    expect(original.texto).toBe('hola')
  })
})

describe('aplicarEliminados', () => {
  it('convierte en lápida los mensajes cargados', () => {
    const mensajes = [propio({ id: 'm1' }), propio({ id: 'm2', autorId: 'otro', texto: 'x', borrableHasta: null })]
    const r = aplicarEliminados(mensajes, ['m2'])
    expect(r[1]).toMatchObject({ eliminado: true, texto: null })
    expect(r[0]).toBe(mensajes[0])
  })

  it('ignora ids que no están cargados y devuelve la misma lista', () => {
    const mensajes = [propio()]
    expect(aplicarEliminados(mensajes, ['m9'])).toBe(mensajes)
    expect(aplicarEliminados(mensajes, [])).toBe(mensajes)
    expect(aplicarEliminados(mensajes, undefined)).toBe(mensajes)
  })

  it('es idempotente: aplicar dos veces da lo mismo y no recrea lápidas', () => {
    const una = aplicarEliminados([propio()], ['m1'])
    const dos = aplicarEliminados(una, ['m1', 'm1'])
    expect(dos).toBe(una)
    expect(dos[0].eliminado).toBe(true)
  })
})
