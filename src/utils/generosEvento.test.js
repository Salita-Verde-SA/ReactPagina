import { describe, expect, it } from 'vitest'
import { chipsGeneros, generoPrincipal, generosDelEvento } from './generosEvento'

describe('generosDelEvento', () => {
  it('usa la lista y, en datos viejos, el género único', () => {
    expect(generosDelEvento({ generos: ['house', 'techno'] })).toEqual(['house', 'techno'])
    expect(generosDelEvento({ genero: 'rock' })).toEqual(['rock'])
    expect(generosDelEvento({ generos: [], genero: 'rock' })).toEqual(['rock'])
    expect(generosDelEvento({ generos: [' ', null, 'jazz'] })).toEqual(['jazz'])
    expect(generosDelEvento(null)).toEqual([])
  })
})

describe('chipsGeneros', () => {
  it('muestra dos y "+n" con el resto', () => {
    expect(chipsGeneros({ generos: ['cocteleria', 'house', 'techno', 'rock'] })).toEqual({ visibles: ['Coctelería', 'House'], resto: 2 })
  })

  it('con dos o menos no hay resto; sin géneros no hay chips', () => {
    expect(chipsGeneros({ generos: ['house'] })).toEqual({ visibles: ['House'], resto: 0 })
    expect(chipsGeneros({})).toEqual({ visibles: [], resto: 0 })
  })
})

describe('generoPrincipal', () => {
  it('salta mixto y variado, que no sirven para buscar parecidos', () => {
    expect(generoPrincipal({ generos: ['mixto', 'house'] })).toBe('house')
    expect(generoPrincipal({ generos: ['mixto'] })).toBeNull()
    expect(generoPrincipal({ generos: ['polka'] })).toBe('polka')
    expect(generoPrincipal({})).toBeNull()
  })
})
