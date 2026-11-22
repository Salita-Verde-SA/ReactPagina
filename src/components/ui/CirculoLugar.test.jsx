import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))

import CirculoLugar from './CirculoLugar'

const conVideo = { id: 'l1', nombre: 'Nikki Club', tipo: 'BOLICHE', logo: '/img/logo.png', video: { version: 'abc123def456' } }
const sinVideo = { id: 'l2', nombre: 'Queen', tipo: 'BOLICHE', logo: '/img/queen.png', video: null }

let hover = true
let reducido = false
let ahorro = false
const reproducciones = []

beforeEach(() => {
  hover = true
  reducido = false
  ahorro = false
  reproducciones.length = 0
  window.matchMedia = (consulta) => ({
    matches: consulta.includes('hover: hover') ? hover : consulta.includes('prefers-reduced-motion') ? reducido : false,
    media: consulta,
    addEventListener() {},
    removeEventListener() {},
  })
  Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: ahorro }) })
  HTMLMediaElement.prototype.play = vi.fn(function play() {
    reproducciones.push({ evento: 'play', src: this.getAttribute('src') })
    return Promise.resolve()
  })
  HTMLMediaElement.prototype.pause = vi.fn(function pause() {
    reproducciones.push({ evento: 'pause', src: this.getAttribute('src') })
  })
})

afterEach(() => vi.restoreAllMocks())

const montar = (lugar, extra) => render(<MemoryRouter><CirculoLugar lugar={lugar} etiquetaTipo="Boliches" {...extra} /></MemoryRouter>)
const video = (contenedor) => contenedor.querySelector('video')

describe('CirculoLugar', () => {
  it('mantiene la estructura del círculo: enlace con foto, nombre y tipo', () => {
    montar(sinVideo)
    const enlace = screen.getByRole('link', { name: /Queen/ })
    expect(enlace).toHaveAttribute('href', '/lugar/l2')
    expect(enlace).toHaveClass('ui-lugar')
    expect(enlace.querySelector('.ui-lugar__foto img')).toBeInTheDocument()
    expect(screen.getByText('Boliches')).toBeInTheDocument()
  })

  it('sin video no monta un elemento video', () => {
    const { container } = montar(sinVideo)
    expect(video(container)).toBeNull()
  })

  it('con video y mouse monta un video decorativo, silenciado, sin src y sin precargar', () => {
    const { container } = montar(conVideo)
    const v = video(container)
    expect(v).toBeInTheDocument()
    expect(v).toHaveAttribute('aria-hidden', 'true')
    expect(v).toHaveAttribute('preload', 'none')
    expect(v.muted).toBe(true)
    expect(v.loop).toBe(true)
    expect(v).not.toHaveAttribute('src')
    expect(screen.getByRole('link', { name: /Nikki Club/ })).toBeInTheDocument()
  })

  it('al pasar el mouse asigna src con la versión y reproduce; la foto se oculta recién en playing', async () => {
    const usuario = userEvent.setup()
    const { container } = montar(conVideo)
    await usuario.hover(screen.getByRole('link', { name: /Nikki Club/ }))
    const v = video(container)
    expect(v).toHaveAttribute('src', '/api/lugares/l1/video?v=abc123def456')
    expect(v.play).toHaveBeenCalledTimes(1)
    expect(v).not.toHaveClass('ui-lugar__video--visible')
    fireEvent(v, new Event('playing'))
    expect(v).toHaveClass('ui-lugar__video--visible')
  })

  it('al salir pausa, vuelve al inicio y vuelve a mostrar la foto', async () => {
    const usuario = userEvent.setup()
    const { container } = montar(conVideo)
    const enlace = screen.getByRole('link', { name: /Nikki Club/ })
    await usuario.hover(enlace)
    const v = video(container)
    fireEvent(v, new Event('playing'))
    v.currentTime = 3
    await usuario.unhover(enlace)
    expect(v.pause).toHaveBeenCalled()
    expect(v.currentTime).toBe(0)
    expect(v).not.toHaveClass('ui-lugar__video--visible')
  })

  it('el foco con teclado reproduce igual y perder el foco pausa', () => {
    const { container } = montar(conVideo)
    const enlace = screen.getByRole('link', { name: /Nikki Club/ })
    fireEvent.focus(enlace)
    expect(video(container).play).toHaveBeenCalledTimes(1)
    fireEvent.blur(enlace)
    expect(video(container).pause).toHaveBeenCalled()
  })

  it('un toque o un lápiz (pointerType distinto de mouse) no reproduce', () => {
    const { container } = montar(conVideo)
    fireEvent.pointerEnter(screen.getByRole('link', { name: /Nikki Club/ }), { pointerType: 'touch' })
    expect(video(container).play).not.toHaveBeenCalled()
  })

  it('en táctil (sin hover fino) no hay elemento video', () => {
    hover = false
    const { container } = montar(conVideo)
    expect(video(container)).toBeNull()
  })

  it('con movimiento reducido no hay elemento video', () => {
    reducido = true
    const { container } = montar(conVideo)
    expect(video(container)).toBeNull()
  })

  it('con ahorro de datos no hay elemento video', () => {
    ahorro = true
    const { container } = montar(conVideo)
    expect(video(container)).toBeNull()
  })

  it('solo uno a la vez: el video de A se pausa antes de que B reproduzca', async () => {
    const usuario = userEvent.setup()
    const otro = { ...conVideo, id: 'l3', nombre: 'Queen VIP', video: { version: 'zzzzzzzzzzzz' } }
    render(
      <MemoryRouter>
        <CirculoLugar lugar={conVideo} etiquetaTipo="Boliches" />
        <CirculoLugar lugar={otro} etiquetaTipo="Boliches" />
      </MemoryRouter>
    )
    const enlaceA = screen.getByRole('link', { name: /^Nikki Club/ })
    const enlaceB = screen.getByRole('link', { name: /Queen VIP/ })
    await usuario.hover(enlaceA)
    // pasa a B sin que dispare pointerleave de A (movimiento rápido): el controlador igual lo pausa
    fireEvent.pointerEnter(enlaceB, { pointerType: 'mouse' })
    const eventos = reproducciones.map((r) => `${r.evento}:${r.src}`)
    expect(eventos).toEqual([
      'play:/api/lugares/l1/video?v=abc123def456',
      'pause:/api/lugares/l1/video?v=abc123def456',
      'play:/api/lugares/l3/video?v=zzzzzzzzzzzz',
    ])
  })
})
