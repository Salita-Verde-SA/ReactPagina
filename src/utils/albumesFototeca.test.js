import { describe, it, expect } from 'vitest'
import { agruparEnAlbumes, FOTOS_POR_ALBUM, MAX_ALBUMES } from './albumesFototeca'

const fotos = (n) => Array.from({ length: n }, (_, i) => ({ id: `f${i}` }))

describe('agruparEnAlbumes', () => {
  it('sin fotos no hay álbumes', () => {
    expect(agruparEnAlbumes([], [])).toEqual([])
    expect(agruparEnAlbumes(undefined)).toEqual([])
  })

  it('corta de a 10 conservando el orden, con índice y título por posición', () => {
    const albumes = agruparEnAlbumes(fotos(12), [null, 'Verano'])
    expect(albumes).toHaveLength(2)
    expect(albumes[0]).toMatchObject({ indice: 0, titulo: null })
    expect(albumes[0].fotos).toHaveLength(FOTOS_POR_ALBUM)
    expect(albumes[1]).toMatchObject({ indice: 1, titulo: 'Verano' })
    expect(albumes[1].fotos.map((f) => f.id)).toEqual(['f10', 'f11'])
  })

  it('10 exactas es un álbum y 30 son tres; más de 30 no crea un cuarto', () => {
    expect(agruparEnAlbumes(fotos(10))).toHaveLength(1)
    expect(agruparEnAlbumes(fotos(30))).toHaveLength(MAX_ALBUMES)
    expect(agruparEnAlbumes(fotos(35))).toHaveLength(3)
  })

  it('títulos faltantes, en blanco o no-texto quedan en null y se recortan', () => {
    const albumes = agruparEnAlbumes(fotos(21), ['  Uno ', '   '])
    expect(albumes.map((a) => a.titulo)).toEqual(['Uno', null, null])
  })
})
