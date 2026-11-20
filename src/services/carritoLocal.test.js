import { describe, it, expect, beforeEach, vi } from 'vitest'
import { leer, agregar, quitar, vaciar } from './carritoLocal'

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('carritoLocal', () => {
  it('leer devuelve [] si no hay nada, el JSON es inválido o no es array', () => {
    expect(leer()).toEqual([])
    localStorage.setItem('carrito:v1', '{roto')
    expect(leer()).toEqual([])
    localStorage.setItem('carrito:v1', '{"a":1}')
    expect(leer()).toEqual([])
  })

  it('agregar guarda en la clave carrito:v1', () => {
    agregar({ publicacionId: 'e1', tipoEntrada: 'General', cantidad: 2 })
    expect(JSON.parse(localStorage.getItem('carrito:v1'))).toEqual([
      { publicacionId: 'e1', tipoEntrada: 'General', cantidad: 2 },
    ])
  })

  it('agregar suma cantidades del mismo evento y tipo, y separa tipos distintos', () => {
    agregar({ publicacionId: 'e1', tipoEntrada: 'General', cantidad: 2 })
    agregar({ publicacionId: 'e1', tipoEntrada: 'General', cantidad: 1 })
    agregar({ publicacionId: 'e1', tipoEntrada: 'VIP', cantidad: 1 })
    agregar({ publicacionId: 'e2', tipoEntrada: 'General', cantidad: 1 })
    expect(leer()).toEqual([
      { publicacionId: 'e1', tipoEntrada: 'General', cantidad: 3 },
      { publicacionId: 'e1', tipoEntrada: 'VIP', cantidad: 1 },
      { publicacionId: 'e2', tipoEntrada: 'General', cantidad: 1 },
    ])
  })

  it('quitar elimina solo el ítem indicado', () => {
    agregar({ publicacionId: 'e1', tipoEntrada: 'General', cantidad: 1 })
    agregar({ publicacionId: 'e1', tipoEntrada: 'VIP', cantidad: 1 })
    quitar('e1', 'General')
    expect(leer()).toEqual([{ publicacionId: 'e1', tipoEntrada: 'VIP', cantidad: 1 }])
  })

  it('vaciar deja el carrito vacío', () => {
    agregar({ publicacionId: 'e1', tipoEntrada: 'General', cantidad: 1 })
    vaciar()
    expect(leer()).toEqual([])
  })

  it('si localStorage falla no lanza y lee vacío', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    expect(leer()).toEqual([])
    expect(() => agregar({ publicacionId: 'e1', tipoEntrada: 'G', cantidad: 1 })).not.toThrow()
    expect(() => vaciar()).not.toThrow()
  })
})
