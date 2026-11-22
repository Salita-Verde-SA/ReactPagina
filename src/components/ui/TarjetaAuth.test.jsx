import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import TarjetaAuth from './TarjetaAuth'

describe('TarjetaAuth', () => {
  it('lockup de marca: la paleta decorativa (alt vacío) va a la izquierda del h1 en la misma fila', () => {
    const { container } = render(<TarjetaAuth titulo="Iniciar sesión">x</TarjetaAuth>)
    const logo = container.querySelector('img.ui-auth__logo')
    expect(logo).toHaveAttribute('src', '/img/paletaenverde.png')
    expect(logo).toHaveAttribute('alt', '')
    expect(logo).toHaveAttribute('width', '44')
    const h1 = screen.getByRole('heading', { level: 1, name: 'Iniciar sesión' })
    expect(Boolean(logo.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
    expect(logo.parentElement).toBe(h1.parentElement)
    expect(logo.parentElement).toHaveClass('ui-auth__marca')
  })
  it('el subtítulo queda fuera de la fila del lockup', () => {
    const { container } = render(<TarjetaAuth titulo="Registro" subtitulo="Hola">x</TarjetaAuth>)
    expect(container.querySelector('.ui-auth__marca p')).toBeNull()
    expect(screen.getByText('Hola')).toBeInTheDocument()
  })
  it('también en la variante ancha', () => {
    const { container } = render(<TarjetaAuth titulo="Registro" ancha>x</TarjetaAuth>)
    expect(container.querySelectorAll('img.ui-auth__logo')).toHaveLength(1)
  })
})

describe('TarjetaAuth — soloLogo', () => {
  it('muestra solo el logo centrado y mantiene el h1 para lectores de pantalla', () => {
    const { container } = render(<TarjetaAuth soloLogo titulo="Iniciar sesión" subtitulo="Hola">x</TarjetaAuth>)
    expect(container.querySelector('.ui-auth__cabecera--logo')).not.toBeNull()
    const h1 = container.querySelector('h1')
    expect(h1).toHaveTextContent('Iniciar sesión')
    expect(h1).toHaveClass('solo-lectores')
    expect(container.querySelector('.ui-auth__cabecera p')).toBeNull()
  })

  it('soloLogo agrega el modificador ui-auth--logo (padding superior simétrico) y el modo normal no', () => {
    const a = render(<TarjetaAuth titulo="Login" soloLogo>x</TarjetaAuth>)
    expect(a.container.querySelector('section')).toHaveClass('ui-auth', 'ui-auth--logo')
    const b = render(<TarjetaAuth titulo="Registro">x</TarjetaAuth>)
    expect(b.container.querySelector('section')).not.toHaveClass('ui-auth--logo')
  })
})
