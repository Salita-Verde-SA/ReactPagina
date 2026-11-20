import { describe, it, expect } from 'vitest'
import {
  TIPOS_LUGAR,
  lugaresData,
  generosData,
  subtiposPorLugar,
  tipoLugarDeId,
  todosLosGeneros,
} from './catalogos'

describe('catalogos', () => {
  it('los 16 lugares mapean a valores únicos del enum TipoLugar', () => {
    expect(lugaresData).toHaveLength(16)
    const tipos = lugaresData.map((l) => l.tipoLugar)
    expect(new Set(tipos).size).toBe(16)
    tipos.forEach((t) => expect(TIPOS_LUGAR).toContain(t))
  })

  it('tipoLugarDeId traduce ids de UI y devuelve undefined para desconocidos o todos', () => {
    expect(tipoLugarDeId('boliches')).toBe('BOLICHE')
    expect(tipoLugarDeId('standups')).toBe('STAND_UP')
    expect(tipoLugarDeId('cineairelibre')).toBe('CINE_AIRE_LIBRE')
    expect(tipoLugarDeId('todos')).toBeUndefined()
    expect(tipoLugarDeId('nada')).toBeUndefined()
  })

  it('los ids de género y subtipo son slugs del backend (minúscula, sin tildes ni espacios)', () => {
    const todos = [...generosData, ...Object.values(subtiposPorLugar).flat()]
    todos.forEach((g) => expect(g.id).toMatch(/^[a-z0-9_-]+$/))
    expect(subtiposPorLugar.restaurantes.map((s) => s.id)).toContain('tenedorlibre')
  })

  it('subtiposPorLugar.todos son los géneros y las claves existen como lugares', () => {
    expect(subtiposPorLugar.todos).toBe(generosData)
    const ids = lugaresData.map((l) => l.id)
    Object.keys(subtiposPorLugar)
      .filter((k) => k !== 'todos')
      .forEach((k) => expect(ids).toContain(k))
  })
})

describe('todosLosGeneros', () => {
  it('junta géneros y subtipos de todos los lugares sin repetir ids', () => {
    const generos = todosLosGeneros()
    const ids = generos.map((g) => g.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(expect.arrayContaining(['techno', 'rock', 'cerveceria', 'sushi', 'folklore']))
    generos.forEach((g) => expect(g).toEqual({ id: expect.any(String), label: expect.any(String) }))
  })
})
