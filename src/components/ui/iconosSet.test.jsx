import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import Icono from './Icono'
import { ICONOS, EQUIVALENCIAS_CDN } from './iconos'

const NUEVOS = [
  'volver', 'siguiente', 'ojo', 'ojo-tachado', 'candado', 'usuario', 'usuario-mas', 'usuario-check',
  'usuario-menos', 'usuario-x', 'correo', 'arroba', 'telefono', 'calendario', 'ticket', 'grafico',
  'estadisticas', 'engranaje', 'ajustes', 'salir-sesion', 'papelera', 'editar', 'guardar', 'subir',
  'imagen', 'camara', 'documento', 'escudo', 'compartir', 'mas-opciones', 'globo', 'edificio', 'tienda',
  'musica', 'microfono', 'etiqueta', 'qr', 'reloj', 'enviar', 'enlace-externo', 'regalo', 'brujula',
  'carrito-vacio', 'rotar-izq', 'rotar-der', 'espejo', 'recortar', 'varita', 'mover', 'deshacer', 'rehacer', 'curvas', 'texto', 'emoji', 'marco', 'arrastrar', 'bloquear', 'menos', 'arriba', 'abajo', 'enlace', 'asistire',
]

const html = (nombre) => render(<Icono nombre={nombre} />).container.innerHTML

describe('set de íconos locales', () => {
  it.each(NUEVOS)('"%s" tiene dibujo propio (no es el respaldo)', (nombre) => {
    expect(ICONOS[nombre], nombre).toBeDefined()
    expect(html(nombre)).not.toBe(html('pin'))
  })

  it('todos los nombres del set tienen un dibujo distinto', () => {
    const vistos = new Map()
    for (const nombre of Object.keys(ICONOS)) {
      const dibujo = JSON.stringify(ICONOS[nombre])
      expect(vistos.get(dibujo), `${nombre} repite el dibujo de ${vistos.get(dibujo)}`).toBeUndefined()
      vistos.set(dibujo, nombre)
    }
  })

  it('un nombre desconocido dibuja "pin" y avisa en desarrollo', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(html('no-existe')).toBe(html('pin'))
    expect(aviso).toHaveBeenCalled()
    aviso.mockRestore()
  })

  it('cada equivalencia CDN apunta a un nombre existente del set', () => {
    const entradas = Object.entries(EQUIVALENCIAS_CDN)
    expect(entradas.length).toBeGreaterThan(80)
    for (const [clase, nombre] of entradas) expect(ICONOS[nombre], `${clase} -> ${nombre}`).toBeDefined()
  })

  it('conceptos equivalentes comparten un único dibujo', () => {
    expect(EQUIVALENCIAS_CDN['bi-arrow-left']).toBe('volver')
    expect(EQUIVALENCIAS_CDN['fa-arrow-left']).toBe('volver')
    expect(EQUIVALENCIAS_CDN['bi-eye']).toBe('ojo')
    expect(EQUIVALENCIAS_CDN['bi-eye-slash']).toBe('ojo-tachado')
    expect(EQUIVALENCIAS_CDN['fa-map-marker-alt']).toBe('pin')
    expect(EQUIVALENCIAS_CDN['bi-geo-alt-fill']).toBe('pin')
  })
})
