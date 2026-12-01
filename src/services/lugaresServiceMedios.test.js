import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn(), subirConProgreso: vi.fn() },
  construirUrl: (ruta) => `/api${ruta}`,
}))

import { api } from './api'
import {
  ordenarFotosLugar,
  quitarFotoLugar,
  quitarLogoLugar,
  subirFotoLugar,
  subirLogoLugar,
  ubicacionesPendientes,
  verificarLugar,
  verificarUbicacionLugar,
} from './lugaresService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset())
})

describe('lugaresService: medios y ubicación', () => {
  it('logo: sube con progreso y se quita con DELETE', async () => {
    const archivo = new File(['x'], 'logo.webp', { type: 'image/webp' })
    await subirLogoLugar('l1', archivo, { onProgreso: vi.fn() })
    const [ruta, formulario] = api.subirConProgreso.mock.calls[0]
    expect(ruta).toBe('/lugares/l1/logo')
    expect(formulario.get('archivo')).toBe(archivo)
    await quitarLogoLugar('l1')
    expect(api.delete).toHaveBeenCalledWith('/lugares/l1/logo')
  })

  it('fotos: subir, ordenar y quitar', async () => {
    const archivo = new File(['x'], 'f.webp', { type: 'image/webp' })
    await subirFotoLugar('l1', archivo)
    expect(api.subirConProgreso.mock.calls[0][0]).toBe('/lugares/l1/fotos')
    await ordenarFotosLugar('l1', ['b', 'a'])
    expect(api.put).toHaveBeenCalledWith('/lugares/l1/fotos/orden', { imagenes: ['b', 'a'] })
    await quitarFotoLugar('l1', 'a b.webp')
    expect(api.delete).toHaveBeenCalledWith('/lugares/l1/fotos/a%20b.webp')
  })

  it('verificarLugar sin ubicación no manda cuerpo y con ubicación sí', async () => {
    await verificarLugar('l1')
    expect(api.patch).toHaveBeenLastCalledWith('/lugares/l1/verificar')
    await verificarLugar('l1', { enlaceMapa: 'https://maps.example/@-32.8,-68.8,17z' })
    expect(api.patch).toHaveBeenLastCalledWith('/lugares/l1/verificar', { enlaceMapa: 'https://maps.example/@-32.8,-68.8,17z' })
  })

  it('verificarUbicacionLugar y la lista de pendientes usan sus rutas', async () => {
    await verificarUbicacionLugar('l1', { latitud: -32.8, longitud: -68.8 })
    expect(api.patch).toHaveBeenCalledWith('/lugares/l1/ubicacion', { latitud: -32.8, longitud: -68.8 })
    api.get.mockResolvedValue({ contenido: [] })
    await ubicacionesPendientes(2)
    expect(api.get).toHaveBeenCalledWith('/lugares/ubicaciones-pendientes?page=2', undefined)
  })
})
