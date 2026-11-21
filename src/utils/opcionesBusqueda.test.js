import { describe, it, expect } from 'vitest'
import { armarOpciones, destinoDe, rutaVerTodos } from './opcionesBusqueda'

const resultados = {
  eventos: [{ id: 'e1' }],
  lugares: [{ id: 'l1' }, { id: 'l2' }],
  personas: [{ id: 'u1', username: 'ana' }],
}

describe('armarOpciones', () => {
  it('ordena Personas, Lugares, Eventos con índice plano continuo', () => {
    const { grupos, planas } = armarOpciones(resultados)
    expect(grupos.map((g) => g.titulo)).toEqual(['Personas', 'Lugares', 'Eventos'])
    expect(planas.map((o) => `${o.tipo}:${o.indice}`)).toEqual(['persona:0', 'lugar:1', 'lugar:2', 'evento:3'])
  })

  it('omite los grupos vacíos y tolera respuesta nula', () => {
    expect(armarOpciones({ eventos: [], lugares: [{ id: 'l' }], personas: [] }).grupos.map((g) => g.tipo)).toEqual(['lugar'])
    expect(armarOpciones(null).planas).toEqual([])
  })
})

describe('destinos', () => {
  it('persona -> perfil, lugar -> lugar, evento -> evento', () => {
    expect(destinoDe('persona', { username: 'ana.p' })).toBe('/perfil/ana.p')
    expect(destinoDe('lugar', { id: 'l1' })).toBe('/lugar/l1')
    expect(destinoDe('evento', { id: 'e1' })).toBe('/evento/e1')
  })

  it('ver todos codifica la consulta', () => {
    expect(rutaVerTodos(' peña & co ')).toBe('/buscar?q=pe%C3%B1a+%26+co&tipo=todo')
  })
})
