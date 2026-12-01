import { describe, expect, it } from 'vitest'
import fixture from './__fixtures__/catalogoGeneros.json'
import {
  CATALOGO_GENEROS,
  MAX_GENEROS,
  SUGERIDOS_POR_TIPO,
  TIPOS_LUGAR,
  etiquetaGenero,
  generoDelCatalogo,
  sugeridosDe,
  todosLosGeneros,
} from './catalogos'

describe('contrato con el backend (CatalogoGeneros)', () => {
  it('tiene exactamente los mismos géneros, etiquetas y grupos, en el mismo orden', () => {
    expect(CATALOGO_GENEROS).toEqual(fixture.entradas.map((e) => ({ slug: e.slug, etiqueta: e.etiqueta, grupo: e.grupo })))
  })

  it('el máximo de géneros por evento es el del backend', () => {
    expect(MAX_GENEROS).toBe(fixture.maximo)
  })

  it('ofrece los mismos géneros sugeridos para cada tipo de lugar', () => {
    expect(SUGERIDOS_POR_TIPO).toEqual(fixture.sugeridos)
    expect(Object.keys(SUGERIDOS_POR_TIPO).sort()).toEqual([...TIPOS_LUGAR].sort())
  })
})

describe('catálogo de géneros', () => {
  it('no repite slugs y todo sugerido existe en el catálogo', () => {
    const slugs = CATALOGO_GENEROS.map((g) => g.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const { estilos, musica } of Object.values(SUGERIDOS_POR_TIPO)) {
      for (const slug of [...estilos, ...musica]) expect(slugs).toContain(slug)
    }
  })

  it('un bar sugiere sus estilos y la música (con "Música mixta"); un teatro no sugiere nada', () => {
    expect(sugeridosDe('BAR').estilos).toEqual(['cerveceria', 'vinoteca', 'cocteleria'])
    expect(sugeridosDe('BAR').musica).toEqual(expect.arrayContaining(['house', 'mixto']))
    expect(sugeridosDe('TEATRO')).toEqual({ estilos: [], musica: [] })
    expect(sugeridosDe('NO_EXISTE')).toEqual({ estilos: [], musica: [] })
    expect(sugeridosDe(undefined)).toEqual({ estilos: [], musica: [] })
  })

  it('los géneros nuevos tienen etiqueta y entran en los selectores de filtro', () => {
    expect(etiquetaGenero('house')).toBe('House')
    expect(etiquetaGenero('mixto')).toBe('Música mixta')
    expect(etiquetaGenero('variado')).toBe('Variado')
    expect(todosLosGeneros().map((g) => g.id)).toEqual(expect.arrayContaining(['house', 'cumbia', 'cuarteto', 'mixto', 'variado']))
  })

  it('un valor viejo fuera del catálogo se sigue mostrando legible', () => {
    expect(etiquetaGenero('polka_espacial')).toBe('Polka espacial')
    expect(etiquetaGenero('Cervecería Artesanal')).toBe('Cervecería Artesanal')
    expect(etiquetaGenero('')).toBe('')
    expect(generoDelCatalogo('techno')).toMatchObject({ grupo: 'MUSICA' })
    expect(generoDelCatalogo('nada')).toBeUndefined()
  })
})
