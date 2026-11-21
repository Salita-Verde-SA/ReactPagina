import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Alerta from './Alerta'

describe('Alerta', () => {
  it.each([
    ['info', 'ui-alerta--info'],
    ['exito', 'ui-alerta--exito'],
    ['advertencia', 'ui-alerta--advertencia'],
    ['error', 'ui-alerta--error'],
  ])('la variante %s aplica su clase y un ícono decorativo', (variante, clase) => {
    const { container } = render(<Alerta variante={variante}>Mensaje</Alerta>)
    expect(container.firstChild).toHaveClass('ui-alerta', clase)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Mensaje')).toBeInTheDocument()
  })

  it('el error usa role="alert" y el resto role="status"', () => {
    const { rerender } = render(<Alerta variante="error">No se pudo guardar</Alerta>)
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar')
    for (const variante of ['info', 'exito', 'advertencia']) {
      rerender(<Alerta variante={variante}>Texto</Alerta>)
      expect(screen.getByRole('status')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).toBeNull()
    }
  })

  it('por defecto es informativa', () => {
    const { container } = render(<Alerta>Hola</Alerta>)
    expect(container.firstChild).toHaveClass('ui-alerta--info')
  })

  it('muestra un título opcional y una acción opcional', async () => {
    const onClick = vi.fn()
    render(
      <Alerta variante="advertencia" titulo="Atención" accion={{ texto: 'Reintentar', onClick }}>
        Revisá tus datos
      </Alerta>
    )
    expect(screen.getByText('Atención')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
