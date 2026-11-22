import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))

import VideoLugar from './VideoLugar'

const lugar = { id: 'l1', nombre: 'Nikki Club', video: { version: 'abc123def456' } }
const URL_VIDEO = '/api/lugares/l1/video?v=abc123def456'

let hover = true
let reducido = false
let observador = null

class ObservadorFalso {
  constructor(alCambiar) {
    this.alCambiar = alCambiar
    observador = this
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  emitir(visible) {
    this.alCambiar([{ isIntersecting: visible }])
  }
}

beforeEach(() => {
  hover = true
  reducido = false
  observador = null
  vi.stubGlobal('IntersectionObserver', ObservadorFalso)
  window.matchMedia = (consulta) => ({
    matches: consulta.includes('hover: hover') ? hover : consulta.includes('prefers-reduced-motion') ? reducido : false,
    media: consulta,
    addEventListener() {},
    removeEventListener() {},
  })
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve())
  HTMLMediaElement.prototype.pause = vi.fn()
})

afterEach(() => vi.unstubAllGlobals())

const montar = () => render(<VideoLugar lugar={lugar} portada="/img/portada.jpg" />)

describe('VideoLugar en escritorio con mouse', () => {
  it('muestra un video silenciado y en bucle con la URL versionada y un botón para pausarlo', () => {
    const { container } = montar()
    const video = container.querySelector('video')
    expect(video).toHaveAttribute('src', URL_VIDEO)
    expect(video.muted).toBe(true)
    expect(video.loop).toBe(true)
    expect(video).not.toHaveAttribute('controls')
    expect(screen.getByRole('button', { name: 'Pausar video' })).toBeInTheDocument()
  })

  it('reproduce solo mientras está visible y se pausa al salir de la vista', () => {
    const { container } = montar()
    const video = container.querySelector('video')
    expect(video.play).not.toHaveBeenCalled()
    act(() => observador.emitir(true))
    expect(video.play).toHaveBeenCalledTimes(1)
    act(() => observador.emitir(false))
    expect(video.pause).toHaveBeenCalled()
  })

  it('el botón pausa y reanuda, y la pausa manual gana aunque siga visible', async () => {
    const usuario = userEvent.setup()
    const { container } = montar()
    const video = container.querySelector('video')
    act(() => observador.emitir(true))
    await usuario.click(screen.getByRole('button', { name: 'Pausar video' }))
    expect(video.pause).toHaveBeenCalled()
    const boton = screen.getByRole('button', { name: 'Reproducir video' })
    act(() => observador.emitir(false))
    act(() => observador.emitir(true))
    expect(video.play).toHaveBeenCalledTimes(1) // no se reanuda sola
    await usuario.click(boton)
    expect(video.play).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('button', { name: 'Pausar video' })).toBeInTheDocument()
  })
})

describe('VideoLugar en celular, táctil o movimiento reducido', () => {
  it('en táctil muestra la foto y "Reproducir video" sin descargar el video', () => {
    hover = false
    const { container } = montar()
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelector('img')).toHaveAttribute('src', '/img/portada.jpg')
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
  })

  it('con movimiento reducido tampoco autorreproduce', () => {
    reducido = true
    const { container } = montar()
    expect(container.querySelector('video')).toBeNull()
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
  })

  it('al tocar "Reproducir video" carga y reproduce con controles', async () => {
    hover = false
    const usuario = userEvent.setup()
    const { container } = montar()
    await usuario.click(screen.getByRole('button', { name: 'Reproducir video' }))
    const video = container.querySelector('video')
    expect(video).toHaveAttribute('src', URL_VIDEO)
    expect(video).toHaveAttribute('controls')
    expect(video.play).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Reproducir video' })).not.toBeInTheDocument()
  })
})
