import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import { api } from './api'
import { InteraccionesFotoService } from './interaccionesFotoService'

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset().mockResolvedValue({}))
})

describe('InteraccionesFotoService', () => {
  it('estado y me gusta van por la ruta del dueño de la foto', async () => {
    await InteraccionesFotoService.interacciones('u 1', 'f1')
    expect(api.get).toHaveBeenCalledWith('/usuarios/u%201/fototeca/fotos/f1/interacciones', undefined)
    await InteraccionesFotoService.darMeGusta('u1', 'f1')
    expect(api.put).toHaveBeenCalledWith('/usuarios/u1/fototeca/fotos/f1/me-gusta', undefined, undefined)
    await InteraccionesFotoService.quitarMeGusta('u1', 'f1')
    expect(api.delete).toHaveBeenCalledWith('/usuarios/u1/fototeca/fotos/f1/me-gusta', undefined)
  })

  it('quiénes dieron me gusta pagina y omite parámetros vacíos', async () => {
    await InteraccionesFotoService.personasMeGusta('u1', 'f1', { page: 1, size: 20 })
    expect(api.get).toHaveBeenCalledWith('/usuarios/u1/fototeca/fotos/f1/me-gusta/personas?page=1&size=20', undefined)
    await InteraccionesFotoService.personasMeGusta('u1', 'f1')
    expect(api.get).toHaveBeenLastCalledWith('/usuarios/u1/fototeca/fotos/f1/me-gusta/personas', undefined)
  })

  it('comentarios: lee con cursor, publica y borra', async () => {
    await InteraccionesFotoService.comentarios('u1', 'f1', { antesDe: 'c9', size: 20 })
    expect(api.get).toHaveBeenCalledWith('/usuarios/u1/fototeca/fotos/f1/comentarios?antesDe=c9&size=20', undefined)
    await InteraccionesFotoService.comentar('u1', 'f1', 'Qué noche')
    expect(api.post).toHaveBeenCalledWith('/usuarios/u1/fototeca/fotos/f1/comentarios', { texto: 'Qué noche' }, undefined)
    await InteraccionesFotoService.borrarComentario('u1', 'f1', 'c 1')
    expect(api.delete).toHaveBeenCalledWith('/usuarios/u1/fototeca/fotos/f1/comentarios/c%201', undefined)
  })

  it('cerrar comentarios usa la ruta propia (sin id del dueño)', async () => {
    await InteraccionesFotoService.cerrarComentarios('f1', true)
    expect(api.patch).toHaveBeenCalledWith('/usuarios/me/fototeca/fotos/f1/interacciones', { comentariosCerrados: true }, undefined)
    await InteraccionesFotoService.cerrarComentarios('f1', false)
    expect(api.patch).toHaveBeenLastCalledWith('/usuarios/me/fototeca/fotos/f1/interacciones', { comentariosCerrados: false }, undefined)
  })
})
