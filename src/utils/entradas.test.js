import { describe, it, expect } from 'vitest'
import { opcionesDeEntrada, totalEntradas, precioDesde, formatearPrecio } from './entradas'

describe('formatearPrecio', () => {
  it('formatea en pesos sin decimales ni espacio', () => {
    expect(formatearPrecio(6000)).toBe('$6.000')
    expect(formatearPrecio(18000)).toBe('$18.000')
    expect(formatearPrecio(1234567)).toBe('$1.234.567')
  })
})

const pago = {
  cobraEntrada: true,
  tiposEntrada: [{ nombre: 'General', precio: '6000.00' }, { nombre: 'VIP', precio: 9000 }],
}

describe('opcionesDeEntrada', () => {
  it('usa los tipos reales con precio numérico', () => {
    expect(opcionesDeEntrada(pago)).toEqual([{ nombre: 'General', precio: 6000 }, { nombre: 'VIP', precio: 9000 }])
  })

  it('si no cobra entrada, todo a 0 y una General por defecto', () => {
    expect(opcionesDeEntrada({ cobraEntrada: false, tiposEntrada: [] })).toEqual([{ nombre: 'General', precio: 0 }])
    expect(opcionesDeEntrada({ cobraEntrada: false, tiposEntrada: [{ nombre: 'Libre', precio: 500 }] }))
      .toEqual([{ nombre: 'Libre', precio: 0 }])
  })

  it('un evento pago sin tipos no tiene opciones', () => {
    expect(opcionesDeEntrada({ cobraEntrada: true })).toEqual([])
  })
})

describe('totalEntradas', () => {
  it('multiplica el precio de la elegida por la cantidad', () => {
    const o = opcionesDeEntrada(pago)
    expect(totalEntradas(o, 'General', 2)).toBe(12000)
    expect(totalEntradas(o, 'VIP', 3)).toBe(27000)
  })

  it('0 si no hay selección, la elegida no existe o la cantidad es inválida', () => {
    const o = opcionesDeEntrada(pago)
    expect(totalEntradas(o, null, 2)).toBe(0)
    expect(totalEntradas(o, 'Platea', 2)).toBe(0)
    expect(totalEntradas(o, 'General', 0)).toBe(0)
    expect(totalEntradas([], 'General', 1)).toBe(0)
  })
})

describe('precioDesde', () => {
  it('el mínimo de los tipos pagos', () => {
    expect(precioDesde(pago)).toBe(6000)
  })

  it('0 si es gratis y null si no hay precio que mostrar', () => {
    expect(precioDesde({ cobraEntrada: false, tiposEntrada: [] })).toBe(0)
    expect(precioDesde({ cobraEntrada: true, tiposEntrada: [] })).toBeNull()
  })
})
