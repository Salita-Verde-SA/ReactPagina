import { afterEach, describe, expect, it, vi } from 'vitest'
import { abrirImagen, dimensionesDestino, exportarFoto, exportarOriginalReducido, exportarSinEdicion, prepararFoto } from './imagenFototeca'
import { SALIDA, estadoInicial, matrizExportacion } from './edicionFoto'
import { registrarPaquete } from './stickersFoto'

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

describe('exportarFoto / exportarSinEdicion', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function lienzoFalso({ tipoQueDevuelve = 'image/webp', contexto = true } = {}) {
    const ctx = {
      setTransform: vi.fn(),
      drawImage: vi.fn(),
      getImageData: vi.fn((x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(128), width: w, height: h })),
      putImageData: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillText: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      measureText: vi.fn((t) => ({ width: t.length * 10 })),
      filter: '',
      imageSmoothingQuality: '',
      imageSmoothingEnabled: false,
    }
    const lienzo = {
      width: 0,
      height: 0,
      getContext: () => (contexto ? ctx : null),
      toBlob: vi.fn((cb, tipo) => cb(new Blob(['x'], { type: tipo === 'image/webp' ? tipoQueDevuelve : tipo }))),
    }
    const crear = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag) => (tag === 'canvas' ? lienzo : crear(tag)))
    return { ctx, lienzo }
  }

  it('dibuja siempre en 1080x1350 con la matriz del estado y el filtro', async () => {
    const { ctx, lienzo } = lienzoFalso()
    const bitmap = { width: 4000, height: 3000, close: vi.fn() }
    const estado = { ...estadoInicial(), giro: 90, brillo: 20 }
    const archivo = await exportarFoto(bitmap, estado, 'mi foto.jpg')
    expect(lienzo.width).toBe(1080)
    expect(lienzo.height).toBe(1350)
    expect(ctx.setTransform).toHaveBeenCalledWith(...matrizExportacion(4000, 3000, estado, SALIDA))
    expect(ctx.filter).toBe('brightness(1.2)')
    expect(ctx.drawImage).toHaveBeenCalledWith(bitmap, 0, 0)
    expect(archivo.type).toBe('image/webp')
    expect(archivo.name).toBe('mi foto.webp')
  })

  it('una foto sin ajustes no pone filtro y cae a JPEG si no hay WebP', async () => {
    const { ctx } = lienzoFalso({ tipoQueDevuelve: 'image/png' })
    const archivo = await exportarFoto({ width: 100, height: 100 }, estadoInicial(), 'x.png')
    expect(ctx.filter).toBe('none')
    expect(archivo.type).toBe('image/jpeg')
    expect(archivo.name).toBe('x.jpg')
  })

  it('sin contexto de canvas rechaza', async () => {
    lienzoFalso({ contexto: false })
    await expect(exportarFoto({ width: 10, height: 10 }, estadoInicial(), 'x.png')).rejects.toThrow()
  })

  it('sin ajustes de pixel no lee ni escribe pixeles (solo filtro CSS)', async () => {
    const { ctx } = lienzoFalso()
    await exportarFoto({ width: 100, height: 100 }, { ...estadoInicial(), brillo: 20, filtro: 'bn' }, 'x.png')
    expect(ctx.getImageData).not.toHaveBeenCalled()
    expect(ctx.putImageData).not.toHaveBeenCalled()
  })

  it('con ajustes de pixel procesa el lienzo completo de 1080x1350 despues de dibujar', async () => {
    const { ctx } = lienzoFalso()
    await exportarFoto({ width: 100, height: 100 }, { ...estadoInicial(), temperatura: 50 }, 'x.png')
    expect(ctx.getImageData).toHaveBeenCalledWith(0, 0, 1080, 1350)
    expect(ctx.putImageData).toHaveBeenCalledTimes(1)
    const [datos] = ctx.putImageData.mock.calls[0]
    // la temperatura calida subio el rojo y bajo el azul sobre el gris de partida
    expect(datos.data[0]).toBeGreaterThan(128)
    expect(datos.data[2]).toBeLessThan(128)
    expect(ctx.drawImage.mock.invocationCallOrder[0]).toBeLessThan(ctx.getImageData.mock.invocationCallOrder[0])
    // el filtro ya no se aplica al volver a escribir los pixeles
    expect(ctx.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0)
  })

  it('dibuja las capas de texto y el marco sobre el lienzo final de 1080x1350, despues de los ajustes de pixel', async () => {
    const { ctx } = lienzoFalso()
    const estado = {
      ...estadoInicial(),
      temperatura: 20,
      marco: 'fino',
      capas: [{ id: 'a', tipo: 'texto', texto: 'Hola', x: 0.5, y: 0.5, tam: 0.1, rotacion: 0, fuente: 'figtree', peso: 700, color: '#ffffff', alineacion: 'centro', espaciado: 0, opacidad: 1, fondo: { activo: false, color: '#000000', opacidad: 0.5 }, sombra: false }],
    }
    await exportarFoto({ width: 100, height: 100 }, estado, 'x.png')
    expect(ctx.translate).toHaveBeenCalledWith(540, 675)
    expect(ctx.fillText).toHaveBeenCalledWith('Hola', 0, expect.any(Number))
    expect(ctx.fillRect).toHaveBeenCalledTimes(4)
    expect(ctx.putImageData.mock.invocationCallOrder[0]).toBeLessThan(ctx.fillText.mock.invocationCallOrder[0])
    // el marco y el texto se dibujan con la transformacion identidad (ya no se escala la foto)
    expect(ctx.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0)
    expect(ctx.filter).toBe('none')
  })

  it('un sticker de imagen se descarga antes de exportar y se dibuja con drawImage a tamaño final', async () => {
    registrarPaquete({ id: 'pack-e', etiqueta: 'Pack', tipo: 'imagen', items: [{ id: 'a', etiqueta: 'A', url: '/s/a.webp' }] })
    class ImagenFalsa {
      constructor() {
        this.width = 200
        this.height = 100
      }
      set src(v) {
        this.url = v
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', ImagenFalsa)
    const { ctx } = lienzoFalso()
    const estado = { ...estadoInicial(), capas: [{ id: 'i', tipo: 'sticker', paquete: 'pack-e', stickerId: 'a', texto: '', x: 0.5, y: 0.5, tam: 0.2, rotacion: 0, opacidad: 1, sombra: false }] }
    await exportarFoto({ width: 100, height: 100 }, estado, 'x.png')
    const llamadas = ctx.drawImage.mock.calls.filter((c) => c[0] instanceof ImagenFalsa)
    expect(llamadas).toHaveLength(1)
    expect(llamadas[0].slice(1)).toEqual([-108, -54, 216, 108])
    expect(llamadas[0][0].url).toBe('/s/a.webp')
  })

  it('sin capas ni marco no dibuja nada extra', async () => {
    const { ctx } = lienzoFalso()
    await exportarFoto({ width: 100, height: 100 }, estadoInicial(), 'x.png')
    expect(ctx.fillText).not.toHaveBeenCalled()
    expect(ctx.fillRect).not.toHaveBeenCalled()
  })

  it('exportarFoto acepta otra salida (miniatura): lienzo y matriz a ese tamaño', async () => {
    const { ctx, lienzo } = lienzoFalso()
    const salida = { ancho: 240, alto: 300 }
    await exportarFoto({ width: 4000, height: 3000 }, estadoInicial(), 'mini', salida)
    expect([lienzo.width, lienzo.height]).toEqual([240, 300])
    expect(ctx.setTransform).toHaveBeenCalledWith(...matrizExportacion(4000, 3000, estadoInicial(), salida))
  })

  it('exportarOriginalReducido baja el lado mayor a 2048 sin recortar ni deformar y exporta WebP', async () => {
    const { ctx, lienzo } = lienzoFalso()
    const bitmap = { width: 4000, height: 3000, close: vi.fn() }
    const archivo = await exportarOriginalReducido(bitmap, 'paisaje.jpg')
    expect([lienzo.width, lienzo.height]).toEqual([2048, 1536])
    expect(ctx.drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 2048, 1536)
    expect(archivo.type).toBe('image/webp')
    expect(archivo.name).toBe('paisaje.webp')
  })

  it('exportarOriginalReducido no agranda una imagen chica ni usa filtros', async () => {
    const { ctx, lienzo } = lienzoFalso()
    await exportarOriginalReducido({ width: 800, height: 1000 }, 'a.png')
    expect([lienzo.width, lienzo.height]).toEqual([800, 1000])
    expect(ctx.drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 800, 1000)
    expect(ctx.filter).toBe('')
  })

  it('exportarOriginalReducido rechaza sin contexto de canvas', async () => {
    lienzoFalso({ contexto: false })
    await expect(exportarOriginalReducido({ width: 10, height: 10 }, 'a.png')).rejects.toThrow()
  })

  it('abrirImagen aplica la orientacion EXIF', async () => {
    const bitmap = { width: 5, height: 5 }
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap))
    const archivo = new File(['a'], 'a.jpg', { type: 'image/jpeg' })
    expect(await abrirImagen(archivo)).toBe(bitmap)
    expect(globalThis.createImageBitmap).toHaveBeenCalledWith(archivo, { imageOrientation: 'from-image' })
  })

  it('saltar la edicion recorta al centro 4:5 sin ajustes y cierra el bitmap', async () => {
    const { ctx, lienzo } = lienzoFalso()
    const cerrar = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 3000, height: 4000, close: cerrar }))
    const archivo = await exportarSinEdicion(new File(['a'], 'paisaje.jpg', { type: 'image/jpeg' }))
    expect([lienzo.width, lienzo.height]).toEqual([1080, 1350])
    expect(ctx.setTransform).toHaveBeenCalledWith(...matrizExportacion(3000, 4000, estadoInicial(), SALIDA))
    expect(cerrar).toHaveBeenCalled()
    expect(archivo.name).toBe('paisaje.webp')
  })

  it('una imagen chica se agranda a 1080x1350 (escala mayor a 1)', async () => {
    const { ctx } = lienzoFalso()
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 200, height: 250, close: vi.fn() }))
    await exportarSinEdicion(new File(['a'], 'chica.png', { type: 'image/png' }))
    expect(ctx.setTransform.mock.calls[0][0]).toBeGreaterThan(1)
  })
})
