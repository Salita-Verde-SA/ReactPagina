import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Modal from './Modal'

// Plantilla de test de componente: RTL + jest-dom + user-event, sin contexto ni red.
describe('Modal', () => {
  it('no renderiza nada cuando está cerrado', () => {
    const { container } = render(<Modal isOpen={false} onClose={() => {}} title="Hola" message="Mundo" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('muestra título y mensaje cuando está abierto', () => {
    render(<Modal isOpen onClose={() => {}} title="Aviso" message="Guardado" />)
    expect(screen.getByRole('heading', { name: 'Aviso' })).toBeInTheDocument()
    expect(screen.getByText('Guardado')).toBeInTheDocument()
  })

  it('en tipo confirm, Confirmar ejecuta onConfirm y Cancelar solo cierra', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    render(<Modal isOpen type="confirm" onClose={onClose} onConfirm={onConfirm} message="¿Seguro?" />)

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onConfirm).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
