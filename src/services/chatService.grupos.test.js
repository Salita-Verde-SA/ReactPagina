import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  construirUrl: (ruta) => `/api${ruta}`,
}))

import { api } from './api'
import { chatService } from './chatService'
import { urlFotoGrupo } from '../utils/grupos'

beforeEach(() => {
  api.get.mockReset().mockResolvedValue({})
  api.post.mockReset().mockResolvedValue({})
  api.patch.mockReset().mockResolvedValue({})
  api.delete.mockReset().mockResolvedValue(null)
})

describe('chatService: grupos', () => {
  it('crea un grupo con el nombre y los ids', async () => {
    await chatService.crearGrupo({ nombre: 'Previa', miembros: ['u1', 'u2'] })
    expect(api.post).toHaveBeenCalledWith('/conversaciones/grupos', { nombre: 'Previa', miembros: ['u1', 'u2'] })
  })

  it('renombra por PATCH y solo manda el nombre', async () => {
    await chatService.editarGrupo('g1', 'Cumple')
    expect(api.patch).toHaveBeenCalledWith('/conversaciones/g1/grupo', { nombre: 'Cumple' })
  })

  it('sube la foto como FormData con el campo archivo y la quita con DELETE', async () => {
    const archivo = new File(['x'], 'f.png', { type: 'image/png' })
    await chatService.subirFotoGrupo('g1', archivo)
    const [ruta, cuerpo] = api.post.mock.calls[0]
    expect(ruta).toBe('/conversaciones/g1/foto')
    expect(cuerpo).toBeInstanceOf(FormData)
    expect(cuerpo.get('archivo')).toBe(archivo)
    await chatService.quitarFotoGrupo('g1')
    expect(api.delete).toHaveBeenCalledWith('/conversaciones/g1/foto')
  })

  it('lista, agrega, quita y cambia el rol de miembros', async () => {
    await chatService.miembros('g1')
    expect(api.get).toHaveBeenCalledWith('/conversaciones/g1/miembros', undefined)
    await chatService.agregarMiembros('g1', ['u3'])
    expect(api.post).toHaveBeenCalledWith('/conversaciones/g1/miembros', { usuarios: ['u3'] })
    await chatService.quitarMiembro('g1', 'u3')
    expect(api.delete).toHaveBeenCalledWith('/conversaciones/g1/miembros/u3')
    await chatService.cambiarAdmin('g1', 'u3', true)
    expect(api.patch).toHaveBeenCalledWith('/conversaciones/g1/miembros/u3', { admin: true })
    await chatService.cambiarAdmin('g1', 'u3', false)
    expect(api.patch).toHaveBeenLastCalledWith('/conversaciones/g1/miembros/u3', { admin: false })
  })

  it('salir avisa por POST y emite un evento con el id del grupo', async () => {
    const oyente = vi.fn()
    window.addEventListener('chat:salio-grupo', oyente)
    await chatService.salir('g1')
    window.removeEventListener('chat:salio-grupo', oyente)
    expect(api.post).toHaveBeenCalledWith('/conversaciones/g1/salir')
    expect(oyente).toHaveBeenCalledTimes(1)
    expect(oyente.mock.calls[0][0].detail).toEqual({ id: 'g1' })
  })

  it('candidatos de un grupo codifica la consulta y el id', async () => {
    const signal = new AbortController().signal
    await chatService.candidatosDeGrupo('g 1', 'jo sé', { signal })
    expect(api.get).toHaveBeenCalledWith('/conversaciones/candidatos?grupo=g%201&q=jo%20s%C3%A9&size=20', { signal })
  })

  it('candidatos admite un tamaño de página mayor', async () => {
    await chatService.candidatos('a', undefined, 30)
    expect(api.get).toHaveBeenCalledWith('/conversaciones/candidatos?q=a&size=30', undefined)
  })

  it('compartir suma grupos solo si hay y no manda arreglos vacíos', async () => {
    await chatService.compartirEvento('e1', ['u2'], '¿Vamos?', ['g1'])
    expect(api.post).toHaveBeenLastCalledWith('/publicaciones/e1/compartir', {
      destinatarios: ['u2'],
      grupos: ['g1'],
      texto: '¿Vamos?',
    })
    await chatService.compartirEvento('e1', [], undefined, ['g1', 'g2'])
    expect(api.post).toHaveBeenLastCalledWith('/publicaciones/e1/compartir', { grupos: ['g1', 'g2'] })
    await chatService.compartirEvento('e1', ['u2'], undefined, [])
    expect(api.post).toHaveBeenLastCalledWith('/publicaciones/e1/compartir', { destinatarios: ['u2'] })
  })
})

describe('urlFotoGrupo', () => {
  it('arma la URL de la foto con la versión y devuelve null sin foto', () => {
    expect(urlFotoGrupo('g1', { tieneFoto: true, fotoVersion: 'ab12' })).toBe('/api/conversaciones/g1/foto?v=ab12')
    expect(urlFotoGrupo('g1', { tieneFoto: false })).toBeNull()
    expect(urlFotoGrupo('g1', null)).toBeNull()
  })
})
