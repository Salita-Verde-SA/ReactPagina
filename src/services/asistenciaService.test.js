import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import { api } from './api'
import { AsistenciaService } from './asistenciaService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset().mockResolvedValue({}))
})

describe('AsistenciaService', () => {
  it('marca, desmarca y oculta contra la ruta del evento', async () => {
    await AsistenciaService.marcar('e 1')
    expect(api.put).toHaveBeenCalledWith('/publicaciones/e%201/asistencia', undefined, undefined)
    await AsistenciaService.marcar('e1', true)
    expect(api.put).toHaveBeenLastCalledWith('/publicaciones/e1/asistencia', { oculta: true }, undefined)
    await AsistenciaService.quitar('e1')
    expect(api.delete).toHaveBeenCalledWith('/publicaciones/e1/asistencia', undefined)
    await AsistenciaService.ocultar('e1', false)
    expect(api.patch).toHaveBeenCalledWith('/publicaciones/e1/asistencia', { oculta: false }, undefined)
    await AsistenciaService.mia('e1')
    expect(api.get).toHaveBeenCalledWith('/publicaciones/e1/asistencia/mia', undefined)
  })

  it('amigos que van: por evento y para el inicio, omitiendo parámetros vacíos', async () => {
    await AsistenciaService.amigosVan('e1', { page: 1, size: 20 })
    expect(api.get).toHaveBeenCalledWith('/publicaciones/e1/amigos-van?page=1&size=20', undefined)
    await AsistenciaService.amigosVanInicio({ localidad: 'MAIPU', size: '' })
    expect(api.get).toHaveBeenLastCalledWith('/inicio/amigos-van?localidad=MAIPU', undefined)
  })

  it('actividad de un perfil y favoritos', async () => {
    await AsistenciaService.actividad('u 2', { tipo: 'pasadas', page: 0 })
    expect(api.get).toHaveBeenCalledWith('/usuarios/u%202/actividad?tipo=pasadas&page=0', undefined)
    await AsistenciaService.favoritos({ size: 24 })
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/me/favoritos?size=24', undefined)
  })

  it('me gusta: estado, dar y quitar', async () => {
    await AsistenciaService.meGusta('e1')
    expect(api.get).toHaveBeenCalledWith('/publicaciones/e1/me-gusta', undefined)
    await AsistenciaService.darMeGusta('e1')
    expect(api.put).toHaveBeenCalledWith('/publicaciones/e1/me-gusta', undefined, undefined)
    await AsistenciaService.quitarMeGusta('e1')
    expect(api.delete).toHaveBeenCalledWith('/publicaciones/e1/me-gusta', undefined)
  })
})
