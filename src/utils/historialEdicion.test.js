import { describe, expect, it } from 'vitest'
import { deshacer, historialNuevo, puedeDeshacer, puedeRehacer, rehacer, registrar } from './historialEdicion'

describe('historialEdicion', () => {
  it('arranca sin pasado ni futuro', () => {
    const h = historialNuevo({ n: 0 })
    expect(h.presente).toEqual({ n: 0 })
    expect(puedeDeshacer(h)).toBe(false)
    expect(puedeRehacer(h)).toBe(false)
  })

  it('registrar apila el estado anterior y vacia el futuro', () => {
    let h = historialNuevo({ n: 0 })
    h = registrar(h, { n: 1 }, { ahora: 0 })
    h = registrar(h, { n: 2 }, { ahora: 5000 })
    expect(h.presente).toEqual({ n: 2 })
    expect(h.pasado).toEqual([{ n: 0 }, { n: 1 }])
    expect(puedeDeshacer(h)).toBe(true)
  })

  it('un estado igual (misma referencia) no suma una entrada', () => {
    const base = { n: 0 }
    const h = historialNuevo(base)
    expect(registrar(h, base, { ahora: 1 })).toBe(h)
  })

  it('deshacer y rehacer recorren la historia en orden', () => {
    let h = historialNuevo({ n: 0 })
    h = registrar(h, { n: 1 }, { ahora: 0 })
    h = registrar(h, { n: 2 }, { ahora: 5000 })
    h = deshacer(h)
    expect(h.presente).toEqual({ n: 1 })
    h = deshacer(h)
    expect(h.presente).toEqual({ n: 0 })
    expect(puedeDeshacer(h)).toBe(false)
    expect(deshacer(h)).toBe(h)
    h = rehacer(h)
    expect(h.presente).toEqual({ n: 1 })
    h = rehacer(rehacer(h))
    expect(h.presente).toEqual({ n: 2 })
    expect(puedeRehacer(h)).toBe(false)
  })

  it('un cambio nuevo despues de deshacer descarta el futuro', () => {
    let h = historialNuevo({ n: 0 })
    h = registrar(h, { n: 1 }, { ahora: 0 })
    h = deshacer(h)
    h = registrar(h, { n: 9 }, { ahora: 9000 })
    expect(puedeRehacer(h)).toBe(false)
    expect(h.pasado).toEqual([{ n: 0 }])
  })

  it('los cambios seguidos de la misma clave dentro de la ventana se agrupan en uno', () => {
    let h = historialNuevo({ v: 0 })
    for (let i = 1; i <= 5; i += 1) h = registrar(h, { v: i }, { clave: 'brillo', ahora: i * 100 })
    expect(h.presente).toEqual({ v: 5 })
    expect(h.pasado).toEqual([{ v: 0 }])
    expect(deshacer(h).presente).toEqual({ v: 0 })
  })

  it('otra clave, o pasada la ventana, abre una entrada nueva', () => {
    let h = historialNuevo({ v: 0 })
    h = registrar(h, { v: 1 }, { clave: 'brillo', ahora: 0 })
    h = registrar(h, { v: 2 }, { clave: 'contraste', ahora: 100 })
    h = registrar(h, { v: 3 }, { clave: 'contraste', ahora: 5000 })
    expect(h.pasado).toEqual([{ v: 0 }, { v: 1 }, { v: 2 }])
  })

  it('despues de deshacer, la misma clave ya no se agrupa con lo anterior', () => {
    let h = historialNuevo({ v: 0 })
    h = registrar(h, { v: 1 }, { clave: 'brillo', ahora: 0 })
    h = deshacer(h)
    h = registrar(h, { v: 2 }, { clave: 'brillo', ahora: 50 })
    expect(h.pasado).toEqual([{ v: 0 }])
    expect(h.presente).toEqual({ v: 2 })
  })

  it('guarda como maximo 50 pasos', () => {
    let h = historialNuevo({ v: 0 })
    for (let i = 1; i <= 80; i += 1) h = registrar(h, { v: i }, { ahora: i * 10000 })
    expect(h.pasado).toHaveLength(50)
    expect(h.pasado[0]).toEqual({ v: 30 })
  })
})
