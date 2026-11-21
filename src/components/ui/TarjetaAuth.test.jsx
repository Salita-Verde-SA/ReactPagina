import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import TarjetaAuth from './TarjetaAuth'

describe('TarjetaAuth', () => {
  it('lleva la paleta decorativa (alt vacío) antes del h1', () => {
    const { container } = render(<TarjetaAuth titulo="Iniciar sesión">x</TarjetaAuth>)
    const logo = container.querySelector('img.ui-auth__logo')
    expect(logo).toHaveAttribute('src', '/img/paletaenverde.png')
    expect(logo).toHaveAttribute('alt', '')
    expect(logo).toHaveAttribute('width', '44')
    const h1 = screen.getByRole('heading', { level: 1, name: 'Iniciar sesión' })
    expect(Boolean(logo.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
  })
  it('también en la variante ancha', () => {
    const { container } = render(<TarjetaAuth titulo="Registro" ancha>x</TarjetaAuth>)
    expect(container.querySelectorAll('img.ui-auth__logo')).toHaveLength(1)
  })
  it('el logo va dentro de un disco en relieve decorativo (aria-hidden)', () => {
    const { container } = render(<TarjetaAuth titulo="Iniciar sesión">x</TarjetaAuth>)
    const disco = container.querySelector('.ui-auth__disco')
    expect(disco).toHaveAttribute('aria-hidden', 'true')
    expect(disco.querySelector('img.ui-auth__logo')).not.toBeNull()
  })
  it('las formas neumórficas del fondo son decorativas y no entran en el árbol de accesibilidad', () => {
    const { container } = render(<TarjetaAuth titulo="Iniciar sesión">x</TarjetaAuth>)
    const deco = container.querySelector('.ui-auth-deco')
    expect(deco).toHaveAttribute('aria-hidden', 'true')
    expect(deco.querySelectorAll('.ui-auth-deco__forma').length).toBeGreaterThanOrEqual(4)
    expect(deco.querySelector('a, button, input')).toBeNull()
    expect(screen.queryAllByRole('img')).toHaveLength(0)
  })
})
