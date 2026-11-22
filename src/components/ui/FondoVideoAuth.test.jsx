import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render } from '@testing-library/react'

let reducido = false
vi.mock('../../hooks/usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: () => reducido }))

import FondoVideoAuth from './FondoVideoAuth'

const anchoOriginal = window.innerWidth
const fijarAncho = (ancho) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: ancho })

describe('FondoVideoAuth', () => {
  beforeEach(() => { reducido = false })
  afterEach(() => fijarAncho(anchoOriginal))

  it('en escritorio muestra el video decorativo, silenciado, en loop y sin controles', () => {
    fijarAncho(1280)
    const { container } = render(<FondoVideoAuth />)
    const capa = container.querySelector('.ui-fondo-video')
    expect(capa).toHaveAttribute('aria-hidden', 'true')
    const video = container.querySelector('video')
    expect(video).not.toBeNull()
    expect(video.muted).toBe(true)
    expect(video).toHaveAttribute('loop')
    expect(video).toHaveAttribute('playsinline')
    expect(video).not.toHaveAttribute('controls')
    expect(video.getAttribute('poster')).toMatch(/login-fondo-poster/)
  })

  it('con movimiento reducido muestra solo la imagen fija', () => {
    fijarAncho(1280)
    reducido = true
    const { container } = render(<FondoVideoAuth />)
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelector('img.ui-fondo-video__imagen')).toHaveAttribute('alt', '')
  })

  it('en celular y tablet no renderiza nada (no descarga el video)', () => {
    fijarAncho(800)
    const { container } = render(<FondoVideoAuth />)
    expect(container.firstChild).toBeNull()
  })
})
