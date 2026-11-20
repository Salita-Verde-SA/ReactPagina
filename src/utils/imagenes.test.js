import { describe, it, expect, vi } from 'vitest'

vi.mock('../services/api', () => ({
  construirUrl: (ruta) => `/api${ruta}`,
}))

import { urlPortada, PLACEHOLDER_PORTADA, formatearFechaEvento } from './imagenes'

describe('urlPortada', () => {
  it('rutas /img/ son estáticas y se codifican (espacios)', () => {
    expect(urlPortada({ id: '1', imagenPortada: '/img/img-eventos/Fondo degrade 14.png' })).toBe(
      '/img/img-eventos/Fondo%20degrade%2014.png'
    )
    expect(urlPortada({ id: '1', imagenPortada: '/img/a.jpg' })).toBe('/img/a.jpg')
  })

  it('otro valor no vacío usa el endpoint de portada de la publicación', () => {
    expect(urlPortada({ id: 'abc', imagenPortada: 'portada-123' })).toBe('/api/publicaciones/abc/portada')
  })

  it('vacío, nulo o sin publicación devuelve el placeholder', () => {
    expect(urlPortada({ id: '1', imagenPortada: '' })).toBe(PLACEHOLDER_PORTADA)
    expect(urlPortada({ id: '1', imagenPortada: '   ' })).toBe(PLACEHOLDER_PORTADA)
    expect(urlPortada({ id: '1' })).toBe(PLACEHOLDER_PORTADA)
    expect(urlPortada(null)).toBe(PLACEHOLDER_PORTADA)
  })
})

describe('formatearFechaEvento', () => {
  it('formatea fecha ISO con día de semana, día y mes en español', () => {
    expect(formatearFechaEvento('2026-12-05T22:00:00')).toMatch(/sábado.*5.*diciembre/i)
  })

  it('agrega la hora si se pasa', () => {
    expect(formatearFechaEvento('2026-12-05T22:00:00', '23:30')).toMatch(/23:30/)
  })

  it('devuelve cadena vacía para valores vacíos o inválidos', () => {
    expect(formatearFechaEvento(null)).toBe('')
    expect(formatearFechaEvento('no-es-fecha')).toBe('')
  })
})
