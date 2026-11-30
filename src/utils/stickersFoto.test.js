import { beforeEach, describe, expect, it } from 'vitest'
import { PAQUETE_EMOJIS, anotarReciente, claveSticker, hayStickersDeImagen, leerRecientes, paquetes, registrarPaquete, resolverSticker } from './stickersFoto'

beforeEach(() => {
  globalThis.localStorage?.clear()
})

describe('catalogo de stickers', () => {
  it('el primer paquete es "Emojis" con los mas usados (30 a 40)', () => {
    const [primero] = paquetes()
    expect(primero).toBe(PAQUETE_EMOJIS)
    expect(primero.etiqueta).toBe('Emojis')
    expect(primero.items.length).toBeGreaterThanOrEqual(30)
    expect(primero.items.length).toBeLessThanOrEqual(40)
    for (const glifo of ['😂', '❤️', '🔥', '😍', '🥳', '🎉', '🍻']) expect(primero.items.map((i) => i.id)).toContain(glifo)
    expect(new Set(primero.items.map((i) => i.id)).size).toBe(primero.items.length)
  })

  it('un emoji se resuelve como glifo, sin red', () => {
    expect(resolverSticker('emojis', '🔥')).toEqual({ tipo: 'emoji', glifo: '🔥' })
  })

  it('un paquete de imagenes se enchufa con registrarPaquete y se resuelve por url', () => {
    registrarPaquete({ id: 'fiesta', etiqueta: 'Fiesta', tipo: 'imagen', items: [{ id: 'gorro', etiqueta: 'Gorro', url: '/stickers/gorro.webp' }] })
    expect(paquetes().map((p) => p.id)).toEqual(['emojis', 'fiesta'])
    expect(resolverSticker('fiesta', 'gorro')).toEqual({ tipo: 'imagen', url: '/stickers/gorro.webp', etiqueta: 'Gorro' })
    expect(hayStickersDeImagen([{ tipo: 'sticker', paquete: 'fiesta', stickerId: 'gorro' }])).toBe(true)
    expect(hayStickersDeImagen([{ tipo: 'sticker', paquete: 'emojis', stickerId: '🔥' }])).toBe(false)
    expect(hayStickersDeImagen([{ tipo: 'texto' }])).toBe(false)
  })

  it('registrar un paquete con el mismo id lo reemplaza y uno desconocido no se resuelve', () => {
    registrarPaquete({ id: 'fiesta', etiqueta: 'Fiesta 2', tipo: 'imagen', items: [] })
    expect(paquetes().filter((p) => p.id === 'fiesta')).toHaveLength(1)
    expect(resolverSticker('fiesta', 'gorro')).toBeNull()
    expect(resolverSticker('no-existe', 'x')).toBeNull()
  })

  it('la clave de un sticker une paquete e id', () => {
    expect(claveSticker({ paquete: 'fiesta', stickerId: 'gorro' })).toBe('fiesta:gorro')
  })
})

describe('recientes', () => {
  it('empieza vacio, anota el ultimo primero y no repite', () => {
    expect(leerRecientes()).toEqual([])
    anotarReciente('emojis', '🔥')
    anotarReciente('emojis', '❤️')
    expect(anotarReciente('emojis', '🔥').map((r) => r.stickerId)).toEqual(['🔥', '❤️'])
    expect(leerRecientes().map((r) => r.stickerId)).toEqual(['🔥', '❤️'])
  })

  it('guarda como maximo 12', () => {
    for (let i = 0; i < 20; i += 1) anotarReciente('emojis', `s${i}`)
    expect(leerRecientes()).toHaveLength(12)
    expect(leerRecientes()[0].stickerId).toBe('s19')
  })

  it('datos corruptos en el almacenamiento se ignoran', () => {
    globalThis.localStorage.setItem('fototeca:stickers-recientes:v1', '{no es json')
    expect(leerRecientes()).toEqual([])
    globalThis.localStorage.setItem('fototeca:stickers-recientes:v1', JSON.stringify([{ paquete: 1 }, null, { paquete: 'emojis', stickerId: '🔥' }]))
    expect(leerRecientes()).toEqual([{ paquete: 'emojis', stickerId: '🔥' }])
  })
})
