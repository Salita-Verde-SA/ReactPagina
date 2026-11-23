import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MenuTarjeta from './MenuTarjeta'

function conBoton(rect) {
  const original = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function () {
    return this.getAttribute('aria-haspopup') === 'menu' ? rect : original.call(this)
  }
  return () => {
    Element.prototype.getBoundingClientRect = original
  }
}

const rect = (left, width = 30, top = 100) => ({ left, right: left + width, top, bottom: top + 30, width, height: 30, x: left, y: top })

describe('MenuTarjeta: posición dentro de la pantalla', () => {
  let restaurar
  afterEach(() => restaurar?.())

  it.each([
    ['botón pegado al borde izquierdo', 4],
    ['botón en el medio', 150],
    ['botón pegado al borde derecho', 350],
  ])('%s: el menú queda entero dentro del viewport con 8 px de margen', async (_n, izquierda) => {
    window.innerWidth = 390
    restaurar = conBoton(rect(izquierda))
    const user = userEvent.setup()
    render(<MenuTarjeta onNoMeInteresa={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    const menu = screen.getByRole('menu')
    const left = parseFloat(menu.style.left)
    expect(left).toBeGreaterThanOrEqual(8)
    expect(left + 220).toBeLessThanOrEqual(390 - 8)
    expect(menu.style.right).toBe('')
  })

  it('se alinea al borde derecho del botón cuando hay lugar', async () => {
    window.innerWidth = 390
    restaurar = conBoton(rect(300))
    const user = userEvent.setup()
    render(<MenuTarjeta onNoMeInteresa={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    expect(parseFloat(screen.getByRole('menu').style.left)).toBe(330 - 220)
  })

  it('cierra con clic afuera', async () => {
    restaurar = conBoton(rect(150))
    const user = userEvent.setup()
    render(<><p>afuera</p><MenuTarjeta onNoMeInteresa={vi.fn()} /></>)
    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    await user.click(screen.getByText('afuera'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
