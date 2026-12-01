import { describe, it, expect } from 'vitest'
import { fotosDelEvento, siguienteIndice, pasoPorRueda, ENFRIAMIENTO_RUEDA_MS } from './pilaFotos'
import { PLACEHOLDER_PORTADA } from './imagenes'

describe('fotosDelEvento', () => {
  it('la portada va primero y le siguen las imágenes sin vacíos ni duplicados', () => {
    const fotos = fotosDelEvento({
      id: 'e1',
      imagenPortada: '/img/p.jpg',
      imagenes: ['/img/a.jpg', '/img/p.jpg', '/img/b.jpg', '', '   ', null, '/img/a.jpg'],
    })
    expect(fotos).toEqual(['/img/p.jpg', '/img/a.jpg', '/img/b.jpg'])
  })

  it('sin portada ni imágenes queda solo el placeholder', () => {
    expect(fotosDelEvento({ id: 'e1' })).toEqual([PLACEHOLDER_PORTADA])
    expect(fotosDelEvento({ id: 'e1', imagenPortada: '', imagenes: [] })).toEqual([PLACEHOLDER_PORTADA])
  })

  it('sin portada, las imágenes de la lista siguen detrás del placeholder', () => {
    expect(fotosDelEvento({ id: 'e1', imagenes: ['/img/a.jpg'] })).toEqual([PLACEHOLDER_PORTADA, '/img/a.jpg'])
  })

  it('una portada servida por la API se resuelve y no se repite si también está en la lista', () => {
    const fotos = fotosDelEvento({ id: 'e9', imagenPortada: 'portada.jpg', imagenes: ['portada.jpg', 'https://x.test/a.jpg'] })
    expect(fotos).toHaveLength(2)
    expect(fotos[0]).toMatch(/\/publicaciones\/e9\/portada$/)
    expect(fotos[1]).toBe('https://x.test/a.jpg')
  })

  it('las fotos guardadas por nombre de objeto salen del bucket de imágenes, en el orden del evento', () => {
    const fotos = fotosDelEvento({
      id: 'e1',
      imagenPortada: 'c.webp',
      imagenes: ['c.webp', 'a.webp', 'b.webp', 'a.webp'],
    })
    expect(fotos).toHaveLength(3)
    expect(fotos[0]).toMatch(/\/publicaciones\/e1\/portada$/)
    expect(fotos[1]).toMatch(/\/imagenes\/a\.webp$/)
    expect(fotos[2]).toMatch(/\/imagenes\/b\.webp$/)
  })

  it('un nombre con caracteres raros no se convierte en una URL', () => {
    expect(fotosDelEvento({ id: 'e1', imagenPortada: '/img/p.jpg', imagenes: ['../secreto', 'a b.webp', 'x/y.webp'] })).toEqual(['/img/p.jpg'])
  })

  it('ignora entradas que no son rutas ni URLs válidas y tolera un evento vacío', () => {
    expect(fotosDelEvento({ id: 'e1', imagenPortada: '/img/p.jpg', imagenes: ['javascript:alert(1)', 42, {}] })).toEqual(['/img/p.jpg'])
    expect(fotosDelEvento(null)).toEqual([PLACEHOLDER_PORTADA])
  })
})

describe('siguienteIndice', () => {
  it('avanza y retrocede sin dar la vuelta', () => {
    expect(siguienteIndice(1, 4, 1)).toBe(2)
    expect(siguienteIndice(1, 4, -1)).toBe(0)
    expect(siguienteIndice(3, 4, 1)).toBe(3)
    expect(siguienteIndice(0, 4, -1)).toBe(0)
  })

  it('admite saltos grandes (Inicio y Fin) y un total inválido', () => {
    expect(siguienteIndice(1, 5, Infinity)).toBe(4)
    expect(siguienteIndice(3, 5, -Infinity)).toBe(0)
    expect(siguienteIndice(0, 0, 1)).toBe(0)
    expect(siguienteIndice(7, 3, 0)).toBe(2)
  })
})

describe('pasoPorRueda', () => {
  it('un gesto mueve una foto en la dirección de la rueda', () => {
    expect(pasoPorRueda(80, 0, 1000)).toBe(1)
    expect(pasoPorRueda(-80, 0, 1000)).toBe(-1)
  })

  it('durante el enfriamiento no hace nada', () => {
    expect(pasoPorRueda(80, 1000, 1000 + ENFRIAMIENTO_RUEDA_MS - 1)).toBe(0)
    expect(pasoPorRueda(80, 1000, 1000 + ENFRIAMIENTO_RUEDA_MS)).toBe(1)
  })

  it('un giro mínimo o nulo se ignora', () => {
    expect(pasoPorRueda(0, 0, 1000)).toBe(0)
    expect(pasoPorRueda(2, 0, 1000)).toBe(0)
  })
})
