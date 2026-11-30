import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import {
  TIPOS_LUGAR,
  lugaresData,
  generosData,
  subtiposPorLugar,
  tipoLugarDeId,
  todosLosGeneros,
} from './catalogos'

describe('catalogos', () => {
  it('los 17 lugares mapean a valores únicos del enum TipoLugar', () => {
    expect(lugaresData).toHaveLength(17)
    const tipos = lugaresData.map((l) => l.tipoLugar)
    expect(new Set(tipos).size).toBe(17)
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

describe('excursiones', () => {
  it('es un lugar con tipoLugar EXCURSIONES y subtipos de aire libre con imagen existente', () => {
    expect(lugaresData.find((l) => l.id === 'excursiones')).toMatchObject({
      label: 'Excursiones', tipoLugar: 'EXCURSIONES', type: 'lugar',
    })
    expect(tipoLugarDeId('excursiones')).toBe('EXCURSIONES')
    expect(subtiposPorLugar.excursiones.map((s) => s.id)).toEqual([
      'trekking', 'turismo', 'cabalgata', 'kayak', 'rafting', 'escalada', 'mountain_bike', 'parapente',
      'tirolesa', 'travesia_4x4', 'avistaje_aves', 'termas', 'ski', 'astroturismo',
    ])
    for (const s of subtiposPorLugar.excursiones) {
      expect(existsSync(`public${s.img}`), s.img).toBe(true)
    }
    expect(existsSync(`public${lugaresData.find((l) => l.id === 'excursiones').img}`)).toBe(true)
  })

  it('los subtipos aparecen en el selector de filtros con su etiqueta', () => {
    const ids = todosLosGeneros().map((g) => g.id)
    expect(ids).toEqual(expect.arrayContaining(['kayak', 'rafting', 'travesia_4x4']))
    expect(todosLosGeneros().find((g) => g.id === 'mountain_bike').label).toBe('Mountain bike')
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

  it('degustaciones suma el subtipo maridaje sin repetir ids en el selector de filtros', () => {
    expect(subtiposPorLugar.degustaciones.map((s) => s.id)).toEqual(['vinos', 'cervezas', 'quesos', 'maridaje'])
    const ids = todosLosGeneros().map((g) => g.id)
    expect(ids).toContain('maridaje')
    expect(new Set(ids).size).toBe(ids.length)
    expect(todosLosGeneros().find((g) => g.id === 'maridaje').label).toBe('Maridaje')
  })
})

describe('etiquetaGenero', () => {
  it('traduce ids de género y subtipo a su etiqueta con tildes', async () => {
    const { etiquetaGenero } = await import('./catalogos')
    expect(etiquetaGenero('cocteleria')).toBe('Coctelería')
    expect(etiquetaGenero('vinoteca')).toBe('Vinoteca')
    expect(etiquetaGenero('cerveceria')).toBe('Cervecería')
    expect(etiquetaGenero('techno')).toBe('Techno')
  })

  it('acepta mayúsculas y tildes y respeta etiquetas ya listas', async () => {
    const { etiquetaGenero } = await import('./catalogos')
    expect(etiquetaGenero('Electrónica')).toBe('Electrónica')
    expect(etiquetaGenero('COCTELERIA')).toBe('Coctelería')
  })

  it('un valor desconocido se muestra capitalizado y sin guiones bajos', async () => {
    const { etiquetaGenero } = await import('./catalogos')
    expect(etiquetaGenero('cumbia_villera')).toBe('Cumbia villera')
    expect(etiquetaGenero('')).toBe('')
    expect(etiquetaGenero(undefined)).toBe('')
  })
})
