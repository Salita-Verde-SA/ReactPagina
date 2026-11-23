import { describe, it, expect } from 'vitest'
import { opcionesDeEntrada, precioDesde, formatearPrecio, totalSeleccion, cantidadSeleccion, itemsSeleccion } from './entradas'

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

describe('precioDesde', () => {
  it('el mínimo de los tipos pagos', () => {
    expect(precioDesde(pago)).toBe(6000)
  })

  it('0 si es gratis y null si no hay precio que mostrar', () => {
    expect(precioDesde({ cobraEntrada: false, tiposEntrada: [] })).toBe(0)
    expect(precioDesde({ cobraEntrada: true, tiposEntrada: [] })).toBeNull()
  })
})

describe('selección por tipo (totalSeleccion, cantidadSeleccion, itemsSeleccion)', () => {
  const o = opcionesDeEntrada(pago)

  it('suma precio por cantidad de cada tipo', () => {
    expect(totalSeleccion(o, { General: 2, VIP: 1 })).toBe(21000)
    expect(totalSeleccion(o, { VIP: 3 })).toBe(27000)
  })

  it('el evento gratis suma 0 y los tipos inexistentes o cantidades inválidas se ignoran', () => {
    const gratis = opcionesDeEntrada({ cobraEntrada: false, tiposEntrada: [] })
    expect(totalSeleccion(gratis, { General: 4 })).toBe(0)
    expect(totalSeleccion(o, { Platea: 5, General: -1, VIP: 'x' })).toBe(0)
    expect(totalSeleccion(o, {})).toBe(0)
    expect(totalSeleccion(o, undefined)).toBe(0)
  })

  it('cuenta las entradas de los tipos que existen (también en un evento gratis)', () => {
    expect(cantidadSeleccion(o, { General: 2, VIP: 1 })).toBe(3)
    expect(cantidadSeleccion(o, { General: 2, Platea: 9 })).toBe(2)
    expect(cantidadSeleccion(opcionesDeEntrada({ cobraEntrada: false }), { General: 1 })).toBe(1)
    expect(cantidadSeleccion(o, {})).toBe(0)
  })

  it('itemsSeleccion arma los ítems del carrito de los tipos con cantidad > 0, en el orden de las opciones', () => {
    expect(itemsSeleccion('e1', o, { VIP: 1, General: 2, Platea: 3 })).toEqual([
      { publicacionId: 'e1', tipoEntrada: 'General', cantidad: 2 },
      { publicacionId: 'e1', tipoEntrada: 'VIP', cantidad: 1 },
    ])
    expect(itemsSeleccion('e1', o, { General: 0 })).toEqual([])
  })
})
