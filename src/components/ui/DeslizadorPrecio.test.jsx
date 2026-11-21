import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DeslizadorPrecio from './DeslizadorPrecio'

const pulgar = () => screen.getByRole('slider', { name: 'Precio máximo' })

describe('DeslizadorPrecio', () => {
  it('sin valor está en Sin límite, con aria-valuetext y rango 0..4', () => {
    render(<DeslizadorPrecio onCambio={() => {}} />)
    expect(pulgar()).toHaveAttribute('aria-valuenow', '4')
    expect(pulgar()).toHaveAttribute('aria-valuemin', '0')
    expect(pulgar()).toHaveAttribute('aria-valuemax', '4')
    expect(pulgar()).toHaveAttribute('aria-valuetext', 'Sin límite')
  })

  it('refleja el precioMax: texto del paso y etiqueta actual en negrita', () => {
    const { container } = render(<DeslizadorPrecio valor="10000" onCambio={() => {}} />)
    expect(pulgar()).toHaveAttribute('aria-valuenow', '2')
    expect(pulgar()).toHaveAttribute('aria-valuetext', 'Hasta $10.000')
    expect(container.querySelector('.ui-deslizador__etiquetas .is-actual')).toHaveTextContent('$10.000')
  })

  it('las flechas mueven un paso y emiten el precioMax (string) o undefined', async () => {
    const alCambiar = vi.fn()
    render(<DeslizadorPrecio valor="5000" onCambio={alCambiar} />)
    pulgar().focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(alCambiar).toHaveBeenLastCalledWith('10000')
    await userEvent.keyboard('{ArrowLeft}')
    expect(alCambiar).toHaveBeenLastCalledWith('0')
    await userEvent.keyboard('{End}')
    expect(alCambiar).toHaveBeenLastCalledWith(undefined)
  })

  it('no emite al chocar con los extremos', async () => {
    const alCambiar = vi.fn()
    render(<DeslizadorPrecio valor="0" onCambio={alCambiar} />)
    pulgar().focus()
    await userEvent.keyboard('{ArrowLeft}{Home}')
    expect(alCambiar).not.toHaveBeenCalled()
  })

  it('el puntero sobre la pista elige el paso más cercano y el arrastre termina al soltar', () => {
    const alCambiar = vi.fn()
    const { container } = render(<DeslizadorPrecio valor="0" onCambio={alCambiar} />)
    const pista = container.querySelector('.ui-deslizador__pista')
    const area = container.querySelector('.ui-deslizador__area')
    pista.getBoundingClientRect = () => ({ left: 100, width: 400, right: 500, top: 0, bottom: 10, height: 10 })
    fireEvent.pointerDown(area, { clientX: 300, pointerId: 1 })
    expect(alCambiar).toHaveBeenLastCalledWith('10000')
    fireEvent.pointerMove(area, { clientX: 500, pointerId: 1 })
    expect(alCambiar).toHaveBeenLastCalledWith(undefined)
    fireEvent.pointerUp(area, { pointerId: 1 })
    fireEvent.pointerMove(area, { clientX: 100, pointerId: 1 })
    expect(alCambiar).toHaveBeenCalledTimes(2)
  })
})
