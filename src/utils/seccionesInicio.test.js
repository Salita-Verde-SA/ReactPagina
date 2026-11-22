import { describe, it, expect } from 'vitest'
import { resolverPresentaciones } from './seccionesInicio'

const fija = (id, presentacion) => ({ id, presentacion, fija: true })
const cat = (id, presentacion) => ({ id, presentacion })

const presentaciones = (lista) => lista.map((s) => s.presentacion)
const sinContiguas = (lista) => lista.every((s, i) => i === 0 || s.presentacion !== lista[i - 1].presentacion)

describe('resolverPresentaciones', () => {
  it('no cambia nada si ya no hay dos contiguas iguales', () => {
    const lista = [fija('d', 'BLOQUES'), cat('c1', 'AGENDA'), fija('r', 'CARRUSEL'), cat('c2', 'BLOQUES')]
    expect(resolverPresentaciones(lista)).toEqual(lista)
  })

  it('cambia la de categoría a su alternativa: CARRUSEL a BLOQUES', () => {
    const r = resolverPresentaciones([fija('r', 'CARRUSEL'), cat('c', 'CARRUSEL')])
    expect(presentaciones(r)).toEqual(['CARRUSEL', 'BLOQUES'])
  })

  it('alternativas: BLOQUES a AGENDA y AGENDA a CARRUSEL', () => {
    expect(presentaciones(resolverPresentaciones([fija('l', 'BLOQUES'), cat('c', 'BLOQUES')]))).toEqual(['BLOQUES', 'AGENDA'])
    expect(presentaciones(resolverPresentaciones([fija('l', 'CARRUSEL'), cat('c', 'CARRUSEL')]))).toEqual(['CARRUSEL', 'BLOQUES'])
    expect(presentaciones(resolverPresentaciones([fija('x', 'AGENDA'), cat('c', 'AGENDA')]))).toEqual(['AGENDA', 'CARRUSEL'])
  })

  it('las fijas nunca cambian, aunque choquen entre sí', () => {
    const r = resolverPresentaciones([fija('a', 'BLOQUES'), fija('b', 'BLOQUES')])
    expect(presentaciones(r)).toEqual(['BLOQUES', 'BLOQUES'])
  })

  it('LUGARES no tiene alternativa y se queda', () => {
    const r = resolverPresentaciones([fija('a', 'LUGARES'), cat('c', 'LUGARES')])
    expect(presentaciones(r)).toEqual(['LUGARES', 'LUGARES'])
  })

  it('cambia la de categoría aunque sea la anterior la que choca con una fija posterior', () => {
    const r = resolverPresentaciones([cat('c', 'BLOQUES'), fija('l', 'BLOQUES')])
    expect(presentaciones(r)).toEqual(['AGENDA', 'BLOQUES'])
  })

  it('el orden de D10 con sesión no tiene conflictos para cada catálogo completo', () => {
    // Destacados(B) c1 Recomendados(C) c2 Amigos(C) c3 c4 Más likeados(B) con el patrón [A|L, B|L, L|A, C]
    const patrones = [['AGENDA', 'BLOQUES', 'LUGARES', 'CARRUSEL'], ['LUGARES', 'BLOQUES', 'AGENDA'], ['AGENDA', 'BLOQUES'], ['AGENDA', 'LUGARES']]
    for (const p of patrones) {
      const lista = [
        fija('dest', 'BLOQUES'), cat('c1', p[0]), fija('rec', 'CARRUSEL'), cat('c2', p[1]),
        fija('amigos', 'CARRUSEL'), ...(p[2] ? [cat('c3', p[2])] : []), ...(p[3] ? [cat('c4', p[3])] : []),
        fija('likes', 'BLOQUES'),
      ]
      const r = resolverPresentaciones(lista)
      expect(sinContiguas(r), p.join()).toBe(true)
      expect(r.filter((s) => s.fija).map((s) => s.presentacion)).toEqual(lista.filter((s) => s.fija).map((s) => s.presentacion))
    }
  })

  it('sin la sección de amigos (sin sesión) resuelve los choques que aparecen', () => {
    const lista = [fija('dest', 'BLOQUES'), cat('c1', 'AGENDA'), fija('rec', 'CARRUSEL'), cat('c2', 'BLOQUES'), cat('c3', 'LUGARES'), cat('c4', 'CARRUSEL'), fija('likes', 'BLOQUES')]
    expect(sinContiguas(resolverPresentaciones(lista))).toBe(true)
    const dos = [fija('dest', 'BLOQUES'), cat('c1', 'AGENDA'), fija('rec', 'CARRUSEL'), cat('c2', 'BLOQUES'), fija('likes', 'BLOQUES')]
    const r = resolverPresentaciones(dos)
    expect(presentaciones(r)).toEqual(['BLOQUES', 'AGENDA', 'CARRUSEL', 'AGENDA', 'BLOQUES'])
  })
})
