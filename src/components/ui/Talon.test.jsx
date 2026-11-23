import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Talon from './Talon'

describe('Talon', () => {
  it('por defecto es el talón horizontal (troquel lateral) y dibuja sus hijos', () => {
    const { container } = render(
      <Talon>
        <div className="ui-talon__cuerpo">General</div>
        <div className="ui-talon__troquel">
          <button type="button">Sumar</button>
        </div>
      </Talon>
    )
    const talon = container.querySelector('.ui-talon')
    expect(talon).toHaveClass('ui-talon--horizontal')
    expect(screen.getByText('General')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sumar' })).toBeInTheDocument()
  })

  it('la variante "corte" es la del carrito (corte horizontal perforado)', () => {
    const { container } = render(<Talon variante="corte">Evento</Talon>)
    expect(container.querySelector('.ui-talon')).toHaveClass('ui-talon--corte')
    expect(container.querySelector('.ui-talon')).not.toHaveClass('ui-talon--horizontal')
  })

  it('elegido y agotado se marcan con atributos de datos (el CSS los usa; no es opacity sobre el texto)', () => {
    const { container, rerender } = render(<Talon>x</Talon>)
    const talon = () => container.querySelector('.ui-talon')
    expect(talon()).not.toHaveAttribute('data-elegido')
    expect(talon()).not.toHaveAttribute('data-agotado')
    rerender(<Talon elegido>x</Talon>)
    expect(talon()).toHaveAttribute('data-elegido')
    rerender(<Talon agotado>x</Talon>)
    expect(talon()).toHaveAttribute('data-agotado')
  })

  it('deja pasar atributos accesibles y clases propias (grupo con nombre)', () => {
    render(
      <Talon role="group" aria-label="VIP" className="extra">
        x
      </Talon>
    )
    expect(screen.getByRole('group', { name: 'VIP' })).toHaveClass('ui-talon', 'extra')
  })
})
