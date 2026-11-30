import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CampoPildora from './CampoPildora'

function Controlado(props) {
  const [valor, setValor] = useState(props.inicial ?? '')
  return <CampoPildora etiqueta="Descripción" value={valor} onChange={(e) => setValor(e.target.value)} {...props} />
}

describe('CampoPildora', () => {
  it('el campo tiene nombre accesible por la etiqueta, que no se ve', () => {
    render(<Controlado />)
    const campo = screen.getByRole('textbox', { name: 'Descripción' })
    const etiqueta = document.querySelector('label')
    expect(etiqueta).toHaveClass('solo-lectores')
    expect(campo).toHaveAttribute('id', etiqueta.getAttribute('for'))
  })

  it('no usa la caja de Campo (sin anillo verde ni caja interior) y vive dentro de la pildora', () => {
    render(<Controlado placeholder="Agregá una descripción" />)
    const campo = screen.getByPlaceholderText('Agregá una descripción')
    expect(campo).not.toHaveClass('ui-campo')
    expect(campo.closest('.ui-pildora-campo')).not.toBeNull()
  })

  it('el contador aparece solo pasado el umbral y marca el exceso', async () => {
    render(<Controlado maxLength={140} contadorDesde={120} />)
    const campo = screen.getByRole('textbox')
    await userEvent.type(campo, 'a'.repeat(120))
    expect(screen.queryByText(/\/ 140|\/140/)).toBeNull()
    await userEvent.type(campo, 'a')
    expect(screen.getByText('121/140')).toBeInTheDocument()
  })

  it('muestra las acciones dentro de la pildora, a la derecha del campo', () => {
    render(<Controlado acciones={<button type="button">Guardar</button>} />)
    const pildora = document.querySelector('.ui-pildora-campo')
    expect(pildora).toContainElement(screen.getByRole('button', { name: 'Guardar' }))
    expect(pildora.lastElementChild).toContainElement(screen.getByRole('button', { name: 'Guardar' }))
  })

  it('muestra el avatar o nodo inicial a la izquierda', () => {
    render(<Controlado inicio={<span data-testid="av" />} />)
    const pildora = document.querySelector('.ui-pildora-campo')
    expect(pildora.firstElementChild).toContainElement(screen.getByTestId('av'))
  })

  it('Enter no agrega saltos por defecto y llama onEnviar; con permiteSalto lo deja', async () => {
    const onEnviar = vi.fn()
    const { unmount } = render(<Controlado onEnviar={onEnviar} />)
    await userEvent.type(screen.getByRole('textbox'), 'hola{Enter}')
    expect(screen.getByRole('textbox')).toHaveValue('hola')
    expect(onEnviar).toHaveBeenCalledTimes(1)
    unmount()
    render(<Controlado permiteSalto />)
    await userEvent.type(screen.getByRole('textbox'), 'a{Enter}b')
    expect(screen.getByRole('textbox')).toHaveValue('a\nb')
  })

  it('Escape llama onCancelar', async () => {
    const onCancelar = vi.fn()
    render(<Controlado onCancelar={onCancelar} />)
    await userEvent.type(screen.getByRole('textbox'), 'x{Escape}')
    expect(onCancelar).toHaveBeenCalledTimes(1)
  })

  it('muestra el error accesible', () => {
    render(<Controlado error="No pudimos guardar" />)
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos guardar')
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
  })
})
