import { describe, expect, it } from 'vitest'
import { anuncioMovimiento, anuncioTomado, desplazamientoFila, indiceDestino, moverIndice, velocidadAutoScroll } from './reordenar'

describe('moverIndice', () => {
  it('mueve un elemento hacia adelante y hacia atras sin mutar', () => {
    const lista = Object.freeze(['a', 'b', 'c', 'd'])
    expect(moverIndice(lista, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moverIndice(lista, 3, 1)).toEqual(['a', 'd', 'b', 'c'])
    expect(moverIndice(lista, 1, 2)).toEqual(['a', 'c', 'b', 'd'])
    expect(lista).toEqual(['a', 'b', 'c', 'd'])
  })

  it('mover al mismo lugar, o fuera de rango, devuelve la misma lista', () => {
    const lista = ['a', 'b', 'c']
    expect(moverIndice(lista, 1, 1)).toBe(lista)
    expect(moverIndice(lista, -1, 1)).toBe(lista)
    expect(moverIndice(lista, 0, 3)).toBe(lista)
    expect(moverIndice(lista, 5, 0)).toBe(lista)
    expect(moverIndice(lista, 0.5, 1)).toBe(lista)
  })

  it('conserva todos los elementos y la longitud', () => {
    const lista = [1, 2, 3, 4, 5, 6]
    for (let d = 0; d < 6; d += 1) {
      for (let h = 0; h < 6; h += 1) {
        const r = moverIndice(lista, d, h)
        expect([...r].sort()).toEqual(lista)
        expect(r[h]).toBe(lista[d])
      }
    }
  })

  it('funciona con listas de objetos (se mueve la referencia)', () => {
    const a = { id: 'a' }
    const b = { id: 'b' }
    const r = moverIndice([a, b], 1, 0)
    expect(r[0]).toBe(b)
    expect(r[1]).toBe(a)
  })
})

describe('indiceDestino', () => {
  // filas de 50 px: centros 25, 75, 125, 175
  const centros = [25, 75, 125, 175]
  it('elige la fila cuyo centro esta mas cerca del puntero', () => {
    expect(indiceDestino(centros, 10)).toBe(0)
    expect(indiceDestino(centros, 70)).toBe(1)
    expect(indiceDestino(centros, 140)).toBe(2)
    expect(indiceDestino(centros, 500)).toBe(3)
    expect(indiceDestino(centros, -50)).toBe(0)
  })
  it('en el punto medio entre dos filas pasa a la siguiente solo al cruzarlo', () => {
    expect(indiceDestino(centros, 49)).toBe(0)
    expect(indiceDestino(centros, 51)).toBe(1)
  })
  it('lista vacia devuelve 0', () => {
    expect(indiceDestino([], 10)).toBe(0)
  })
})

describe('desplazamientoFila', () => {
  const h = 50
  it('al bajar una fila, las que quedan en el medio suben una altura', () => {
    // 0 -> 2: las filas 1 y 2 suben
    expect(desplazamientoFila(0, 0, 2, h)).toBe(0)
    expect(desplazamientoFila(1, 0, 2, h)).toBe(-50)
    expect(desplazamientoFila(2, 0, 2, h)).toBe(-50)
    expect(desplazamientoFila(3, 0, 2, h)).toBe(0)
  })
  it('al subir, las del medio bajan una altura', () => {
    // 3 -> 1: las filas 1 y 2 bajan
    expect(desplazamientoFila(0, 3, 1, h)).toBe(0)
    expect(desplazamientoFila(1, 3, 1, h)).toBe(50)
    expect(desplazamientoFila(2, 3, 1, h)).toBe(50)
    expect(desplazamientoFila(3, 3, 1, h)).toBe(0)
  })
  it('sin movimiento nadie se desplaza', () => {
    for (let i = 0; i < 4; i += 1) expect(desplazamientoFila(i, 2, 2, h)).toBe(0)
  })
})

describe('velocidadAutoScroll', () => {
  const caja = { top: 100, bottom: 500 }
  it('lejos de los bordes no hay scroll', () => {
    expect(velocidadAutoScroll(300, caja)).toBe(0)
    expect(velocidadAutoScroll(150, caja)).toBe(0)
  })
  it('cerca del borde superior sube y del inferior baja, mas rapido cuanto mas cerca', () => {
    const arriba = velocidadAutoScroll(110, caja)
    const masArriba = velocidadAutoScroll(100, caja)
    expect(arriba).toBeLessThan(0)
    expect(masArriba).toBeLessThan(arriba)
    const abajo = velocidadAutoScroll(490, caja)
    expect(abajo).toBeGreaterThan(0)
    expect(velocidadAutoScroll(500, caja)).toBeGreaterThan(abajo)
  })
  it('esta acotada por el maximo aun fuera de la caja', () => {
    expect(velocidadAutoScroll(-1000, caja, { max: 14 })).toBe(-14)
    expect(velocidadAutoScroll(9000, caja, { max: 14 })).toBe(14)
  })
})

describe('anuncios', () => {
  it('dicen la posicion y el total', () => {
    expect(anuncioMovimiento(1, 4)).toBe('Movido a la posición 2 de 4')
    expect(anuncioTomado(0, 3)).toMatch(/posición 1 de 3/)
    expect(anuncioTomado(0, 3)).toMatch(/flechas/)
  })
})
