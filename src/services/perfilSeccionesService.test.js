import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import { api } from './api'
import { PerfilSeccionesService } from './perfilSeccionesService'
import { relacionLugar, seguirLugar, dejarDeSeguirLugar, lugaresSeguidosPropios } from './lugaresService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset().mockResolvedValue({}))
})

describe('PerfilSeccionesService', () => {
  it('pide las secciones de una persona y la configuración propia', async () => {
    await PerfilSeccionesService.secciones('u 1')
    expect(api.get).toHaveBeenCalledWith('/usuarios/u%201/secciones', undefined)
    await PerfilSeccionesService.configuracion()
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/me/secciones-perfil', undefined)
  })

  it('guarda el orden con PUT y el cuerpo { secciones }', async () => {
    const secciones = [{ tipo: 'FUI', visible: true }]
    await PerfilSeccionesService.guardar(secciones)
    expect(api.put).toHaveBeenCalledWith('/usuarios/me/secciones-perfil', { secciones }, undefined)
  })

  it('"Ver más" de salidas que me gustan y de lugares que sigo, con paginación', async () => {
    await PerfilSeccionesService.salidasMeGustan('u1', { page: 2, size: 12 })
    expect(api.get).toHaveBeenCalledWith('/usuarios/u1/secciones/salidas-me-gustan?page=2&size=12', undefined)
    await PerfilSeccionesService.lugaresSeguidos('u1', { page: 1 })
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/u1/secciones/lugares-seguidos?page=1', undefined)
  })
})

describe('lugaresService: seguir lugares', () => {
  it('relación, seguir y dejar de seguir apuntan a las rutas de seguimiento', async () => {
    await relacionLugar('L 1')
    expect(api.get).toHaveBeenCalledWith('/lugares/L%201/relacion', undefined)
    await seguirLugar('L1')
    expect(api.post).toHaveBeenCalledWith('/lugares/L1/seguimiento')
    await dejarDeSeguirLugar('L1')
    expect(api.delete).toHaveBeenCalledWith('/lugares/L1/seguimiento')
  })

  it('lista propia de lugares seguidos', async () => {
    await lugaresSeguidosPropios({ page: 1 })
    expect(api.get).toHaveBeenCalledWith('/usuarios/me/lugares-seguidos?page=1', undefined)
  })
})
