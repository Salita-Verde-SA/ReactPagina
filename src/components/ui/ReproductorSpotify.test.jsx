import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ReproductorSpotify from './ReproductorSpotify'
import { urlEmbedSpotify } from '../../utils/spotify'

const anchoOriginal = window.innerWidth
const fijarAncho = (ancho) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: ancho })

describe('urlEmbedSpotify', () => {
  it('convierte enlaces de track, playlist y álbum en URL de embed oscuro', () => {
    expect(urlEmbedSpotify('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=abc'))
      .toBe('https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC?theme=0')
    expect(urlEmbedSpotify('https://open.spotify.com/intl-es/playlist/37i9dQZF1DXcBWIGoYBM5M'))
      .toBe('https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?theme=0')
    expect(urlEmbedSpotify('spotify:album:1DFixLWuPkv3KT3TnV35m3'))
      .toBe('https://open.spotify.com/embed/album/1DFixLWuPkv3KT3TnV35m3?theme=0')
  })
  it('rechaza enlaces que no son de Spotify o vacíos', () => {
    expect(urlEmbedSpotify('https://evil.example.com/track/x')).toBeNull()
    expect(urlEmbedSpotify('')).toBeNull()
    expect(urlEmbedSpotify(undefined)).toBeNull()
  })
})

describe('ReproductorSpotify', () => {
  afterEach(() => fijarAncho(anchoOriginal))
  const enlace = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC'

  it('no se muestra sin enlace válido ni en celular/tablet', () => {
    fijarAncho(1280)
    const { container, rerender } = render(<ReproductorSpotify enlace="" />)
    expect(container.firstChild).toBeNull()
    rerender(<ReproductorSpotify enlace={enlace} />)
    expect(container.firstChild).not.toBeNull()
    fijarAncho(800)
    fireEvent(window, new Event('resize'))
    expect(container.firstChild).toBeNull()
  })

  it('carga el iframe recién al abrirlo y lo mantiene montado al cerrar (la música sigue)', async () => {
    fijarAncho(1280)
    render(<ReproductorSpotify enlace={enlace} />)
    const boton = screen.getByRole('button', { name: /música/i })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(document.querySelector('iframe')).toBeNull()
    await userEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    const iframe = document.querySelector('iframe')
    expect(iframe).toHaveAttribute('src', 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC?theme=0')
    expect(iframe).toHaveAttribute('title', 'Reproductor de Spotify')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(document.querySelector('iframe')).not.toBeNull()
  })

  it('se despliega al pasar el mouse', () => {
    fijarAncho(1280)
    const { container } = render(<ReproductorSpotify enlace={enlace} />)
    fireEvent.mouseEnter(container.querySelector('.ui-reproductor'))
    expect(screen.getByRole('button', { name: /música/i })).toHaveAttribute('aria-expanded', 'true')
    fireEvent.mouseLeave(container.querySelector('.ui-reproductor'))
    expect(screen.getByRole('button', { name: /música/i })).toHaveAttribute('aria-expanded', 'false')
  })
})
