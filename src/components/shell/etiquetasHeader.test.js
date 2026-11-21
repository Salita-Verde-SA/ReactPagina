import { describe, it, expect } from 'vitest'
import { contarEntradas, etiquetaCarrito } from './etiquetasHeader'

describe('contarEntradas', () => {
  it('suma las cantidades de los ítems', () => {
    expect(contarEntradas([{ cantidad: 2 }, { cantidad: 3 }])).toBe(5)
  })
  it('vacío, valores no numéricos o ítems sin cantidad suman 0', () => {
    expect(contarEntradas([])).toBe(0)
    expect(contarEntradas([{ cantidad: 'x' }, {}])).toBe(0)
    expect(contarEntradas(undefined)).toBe(0)
  })
})

describe('etiquetaCarrito', () => {
  it('singular y plural', () => {
    expect(etiquetaCarrito(1)).toBe('Carrito, 1 entrada')
    expect(etiquetaCarrito(4)).toBe('Carrito, 4 entradas')
  })
  it('sin entradas es solo "Carrito"', () => {
    expect(etiquetaCarrito(0)).toBe('Carrito')
  })
})
