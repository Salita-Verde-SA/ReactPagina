import { describe, it, expect, vi, afterEach } from 'vitest'
import { demoAmigosActivo, amigosDemoParaEventos } from './demoAmigos'

const eventos = Array.from({ length: 8 }, (_, i) => ({ id: `e${i}`, titulo: `Evento ${i}` }))

afterEach(() => vi.unstubAllEnvs())

describe('demoAmigosActivo', () => {
  it('está activo en desarrollo por defecto', () => {
    vi.stubEnv('DEV', true)
    vi.stubEnv('VITE_DEMO_AMIGOS', '')
    expect(demoAmigosActivo()).toBe(true)
  })

  it('se apaga con VITE_DEMO_AMIGOS=false', () => {
    vi.stubEnv('DEV', true)
    vi.stubEnv('VITE_DEMO_AMIGOS', 'false')
    expect(demoAmigosActivo()).toBe(false)
  })

  it('es imposible en producción (DEV falso), aunque la variable lo pida', () => {
    vi.stubEnv('DEV', false)
    vi.stubEnv('VITE_DEMO_AMIGOS', 'true')
    expect(demoAmigosActivo()).toBe(false)
    expect(amigosDemoParaEventos(eventos)).toEqual([])
  })
})

describe('amigosDemoParaEventos', () => {
  it('con el demo apagado no devuelve nada', () => {
    expect(amigosDemoParaEventos(eventos, false)).toEqual([])
  })

  it('toma como máximo 6 eventos reales de la lista, cada uno con amigos con nombre e imagen', () => {
    const demo = amigosDemoParaEventos(eventos, true)
    expect(demo.length).toBeGreaterThanOrEqual(4)
    expect(demo.length).toBeLessThanOrEqual(6)
    for (const { evento, amigos } of demo) {
      expect(eventos).toContain(evento)
      expect(amigos.length).toBeGreaterThanOrEqual(2)
      amigos.forEach((a) => {
        expect(a.alt).toBeTruthy()
        expect(a.src).toMatch(/^\/img\//)
      })
    }
  })

  it('es determinista y devuelve vacío sin eventos', () => {
    expect(amigosDemoParaEventos(eventos, true)).toEqual(amigosDemoParaEventos(eventos, true))
    expect(amigosDemoParaEventos([], true)).toEqual([])
    expect(amigosDemoParaEventos(undefined, true)).toEqual([])
  })
})
