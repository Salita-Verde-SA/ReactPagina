import { describe, expect, it } from 'vitest'
import { comentarioDeEnlace, enlaceNotificacionFoto } from './enlacesFoto'

describe('comentarioDeEnlace', () => {
  it('con comentario pide resaltarlo; con comentarios=1 solo abre; sin nada no abre', () => {
    expect(comentarioDeEnlace(new URLSearchParams('foto=f1&comentario=c9'))).toEqual({ resaltar: 'c9' })
    expect(comentarioDeEnlace(new URLSearchParams('foto=f1&comentarios=1'))).toEqual({ resaltar: null })
    expect(comentarioDeEnlace(new URLSearchParams('foto=f1'))).toBeNull()
    expect(comentarioDeEnlace(new URLSearchParams('comentarios=0'))).toBeNull()
  })
})

describe('enlaceNotificacionFoto', () => {
  const foto = { id: 'f 1' }
  it('un me gusta lleva solo a la foto', () => {
    expect(enlaceNotificacionFoto({ tipo: 'ME_GUSTA_FOTO', foto, comentarioId: 'c1' })).toBe('/perfil?foto=f%201')
  })
  it('un comentario con id lleva a ese comentario', () => {
    expect(enlaceNotificacionFoto({ tipo: 'COMENTARIO_FOTO', foto, comentarioId: 'c 1' })).toBe('/perfil?foto=f%201&comentario=c%201')
  })
  it('un comentario sin id abre los comentarios sin resaltar', () => {
    expect(enlaceNotificacionFoto({ tipo: 'COMENTARIO_FOTO', foto })).toBe('/perfil?foto=f%201&comentarios=1')
  })
})
