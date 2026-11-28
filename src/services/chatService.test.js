import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({ api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))

import { api } from './api'
import { chatService } from './chatService'

beforeEach(() => {
  api.get.mockReset().mockResolvedValue({})
  api.post.mockReset().mockResolvedValue({})
  api.delete.mockReset().mockResolvedValue(null)
})

describe('chatService', () => {
  it('lista con página y tamaño y pasa la señal de aborto', async () => {
    const signal = new AbortController().signal
    await chatService.listar(2, 20, { signal })
    expect(api.get).toHaveBeenCalledWith('/conversaciones?page=2&size=20', { signal })
  })

  it('inicia una conversación enviando solo el usuarioId', async () => {
    await chatService.iniciar('u1')
    expect(api.post).toHaveBeenCalledWith('/conversaciones', { usuarioId: 'u1' })
  })

  it('arma la consulta de mensajes solo con los parámetros dados', async () => {
    await chatService.mensajes('c1')
    expect(api.get).toHaveBeenLastCalledWith('/conversaciones/c1/mensajes', undefined)
    await chatService.mensajes('c1', { antesDe: 'm9', tamanio: 30 }, { signal: 's' })
    expect(api.get).toHaveBeenLastCalledWith('/conversaciones/c1/mensajes?antesDe=m9&tamanio=30', { signal: 's' })
    await chatService.mensajes('c1', { despuesDe: 'm9' })
    expect(api.get).toHaveBeenLastCalledWith('/conversaciones/c1/mensajes?despuesDe=m9', undefined)
  })

  it('agrega cambiosDesde a la consulta de mensajes', async () => {
    await chatService.mensajes('c1', { despuesDe: 'm9', cambiosDesde: '2026-11-22T12:00:00Z' })
    expect(api.get).toHaveBeenLastCalledWith(
      '/conversaciones/c1/mensajes?despuesDe=m9&cambiosDesde=2026-11-22T12%3A00%3A00Z',
      undefined
    )
  })

  it('eliminar usa DELETE con el alcance como parámetro y devuelve la respuesta', async () => {
    api.delete.mockResolvedValueOnce({ id: 'm1', eliminado: true })
    expect(await chatService.eliminar('c1', 'm1', 'todos')).toEqual({ id: 'm1', eliminado: true })
    expect(api.delete).toHaveBeenLastCalledWith('/conversaciones/c1/mensajes/m1?alcance=todos')
    expect(await chatService.eliminar('c1', 'm2', 'mi')).toBeNull()
    expect(api.delete).toHaveBeenLastCalledWith('/conversaciones/c1/mensajes/m2?alcance=mi')
  })

  it('envía el texto tal cual, sin escapar', async () => {
    await chatService.enviar('c1', '<b>hola</b>')
    expect(api.post).toHaveBeenCalledWith('/conversaciones/c1/mensajes', { texto: '<b>hola</b>' })
  })

  it('marcarLeidos y noLeidos devuelven solo la cantidad', async () => {
    api.post.mockResolvedValue({ cantidad: 4 })
    api.get.mockResolvedValue({ cantidad: 7 })
    expect(await chatService.marcarLeidos('c1')).toBe(4)
    expect(api.post).toHaveBeenCalledWith('/conversaciones/c1/leidos')
    expect(await chatService.noLeidos()).toBe(7)
    expect(api.get).toHaveBeenLastCalledWith('/conversaciones/no-leidos', undefined)
    api.get.mockResolvedValue(null)
    expect(await chatService.noLeidos()).toBe(0)
  })

  it('escribiendo avisa por POST sin cuerpo', async () => {
    await chatService.escribiendo('c1')
    expect(api.post).toHaveBeenCalledWith('/conversaciones/c1/escribiendo')
  })

  it('candidatos codifica la consulta y pasa la señal', async () => {
    const signal = new AbortController().signal
    await chatService.candidatos('jo sé&x', { signal })
    expect(api.get).toHaveBeenCalledWith('/conversaciones/candidatos?q=jo%20s%C3%A9%26x&size=10', { signal })
  })

  it('comparte un evento con varios amigos con un solo POST a la publicación', async () => {
    api.post.mockResolvedValue({ enviados: [{ usuarioId: 'u2', conversacionId: 'c1' }], noEnviados: [] })
    const respuesta = await chatService.compartirEvento('e1', ['u2', 'u3'], '¿Vamos?')
    expect(api.post).toHaveBeenCalledWith('/publicaciones/e1/compartir', { destinatarios: ['u2', 'u3'], texto: '¿Vamos?' })
    expect(respuesta.enviados).toHaveLength(1)
  })

  it('el texto es opcional: vacío o en blanco no se envía', async () => {
    await chatService.compartirEvento('e1', ['u2'])
    expect(api.post).toHaveBeenLastCalledWith('/publicaciones/e1/compartir', { destinatarios: ['u2'] })
    await chatService.compartirEvento('e1', ['u2'], '   ')
    expect(api.post).toHaveBeenLastCalledWith('/publicaciones/e1/compartir', { destinatarios: ['u2'] })
  })

  it('escribiendoLista consulta la ruta liviana y pasa la señal de aborto', async () => {
    api.get.mockResolvedValueOnce({ conversaciones: [{ id: 'c1', personas: [{ id: 'u2', nombre: 'Ana' }] }] })
    const controlador = new AbortController()
    const respuesta = await chatService.escribiendoLista({ signal: controlador.signal })
    expect(api.get).toHaveBeenLastCalledWith('/conversaciones/escribiendo', { signal: controlador.signal })
    expect(respuesta.conversaciones[0].id).toBe('c1')
    await chatService.escribiendoLista()
    expect(api.get).toHaveBeenLastCalledWith('/conversaciones/escribiendo', undefined)
  })

  it('compartirLugar y compartirPerfil usan su ruta y el mismo cuerpo, con grupos y sin texto en blanco', async () => {
    await chatService.compartirLugar('l1', ['u2', 'u3'], 'Vamos?', ['g1'])
    expect(api.post).toHaveBeenLastCalledWith('/lugares/l1/compartir', {
      destinatarios: ['u2', 'u3'],
      grupos: ['g1'],
      texto: 'Vamos?',
    })
    await chatService.compartirPerfil('u9', ['u2'], '   ')
    expect(api.post).toHaveBeenLastCalledWith('/usuarios/u9/compartir', { destinatarios: ['u2'] })
    await chatService.compartirPerfil('u9', [], undefined, ['g1', 'g2'])
    expect(api.post).toHaveBeenLastCalledWith('/usuarios/u9/compartir', { grupos: ['g1', 'g2'] })
  })
})
