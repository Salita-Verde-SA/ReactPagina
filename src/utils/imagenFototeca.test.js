import { afterEach, describe, expect, it, vi } from 'vitest'
import { dimensionesDestino, prepararFoto } from './imagenFototeca'

describe('dimensionesDestino', () => {
  it('reduce la horizontal por el ancho manteniendo la proporción', () => {
    expect(dimensionesDestino(4000, 3000, 2048)).toEqual({ ancho: 2048, alto: 1536 })
  })
  it('reduce la vertical por el alto', () => {
    expect(dimensionesDestino(3000, 4000, 2048)).toEqual({ ancho: 1536, alto: 2048 })
  })
  it('no agranda una imagen que ya es chica', () => {
    expect(dimensionesDestino(800, 600, 2048)).toEqual({ ancho: 800, alto: 600 })
    expect(dimensionesDestino(2048, 2048, 2048)).toEqual({ ancho: 2048, alto: 2048 })
  })
  it('la cuadrada grande queda cuadrada', () => {
    expect(dimensionesDestino(5000, 5000, 2048)).toEqual({ ancho: 2048, alto: 2048 })
  })
  it('nunca devuelve 0 aunque la proporción sea extrema', () => {
    expect(dimensionesDestino(10000, 1, 2048)).toEqual({ ancho: 2048, alto: 1 })
  })
})

describe('prepararFoto', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  /** `tipoQueDevuelve`: el tipo del blob que produce el canvas falso (un navegador sin WebP devuelve PNG). */
  function preparar({ tipoQueDevuelve = 'image/webp', ancho = 4000, alto = 3000 } = {}) {
    const dibujar = vi.fn()
    const cerrar = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: ancho, height: alto, close: cerrar }))
    const toBlob = vi.fn((callback, tipo) => callback(new Blob(['x'], { type: tipo === 'image/webp' ? tipoQueDevuelve : tipo })))
    const crear = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      if (tag === 'canvas') return { width: 0, height: 0, getContext: () => ({ drawImage: dibujar }), toBlob }
      return crear(tag)
    })
    return { dibujar, cerrar, toBlob }
  }

  it('aplica la orientación, reduce a 2048 y exporta WebP', async () => {
    const { dibujar, cerrar } = preparar()
    const original = new File(['abc'], 'foto.jpg', { type: 'image/jpeg' })
    const resultado = await prepararFoto(original)
    expect(globalThis.createImageBitmap).toHaveBeenCalledWith(original, { imageOrientation: 'from-image' })
    expect(dibujar).toHaveBeenCalledWith(expect.anything(), 0, 0, 2048, 1536)
    expect(cerrar).toHaveBeenCalled()
    expect(resultado.type).toBe('image/webp')
    expect(resultado.name).toBe('foto.webp')
  })

  it('cae a JPEG si el navegador no exporta WebP', async () => {
    preparar({ tipoQueDevuelve: 'image/png' })
    const resultado = await prepararFoto(new File(['abc'], 'foto.png', { type: 'image/png' }))
    expect(resultado.type).toBe('image/jpeg')
    expect(resultado.name).toBe('foto.jpg')
  })

  it('sin createImageBitmap devuelve el original (el servidor igual limpia los metadatos)', async () => {
    vi.stubGlobal('createImageBitmap', undefined)
    const original = new File(['abc'], 'foto.jpg', { type: 'image/jpeg' })
    expect(await prepararFoto(original)).toBe(original)
  })

  it('si falla la decodificación devuelve el original', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('no se puede')))
    const original = new File(['abc'], 'foto.jpg', { type: 'image/jpeg' })
    expect(await prepararFoto(original)).toBe(original)
  })
})
