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

  it('es un diálogo modal etiquetado por su título', () => {
    render(<Modal isOpen onClose={() => {}} title="Aviso" message="Guardado" />)
    const dialogo = screen.getByRole('dialog', { name: 'Aviso' })
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
  })

  it('Escape cierra el modal', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<Modal isOpen onClose={onClose} title="Aviso" message="Guardado" />)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('mueve el foco al diálogo, lo atrapa con Tab y lo devuelve al cerrar', async () => {
    const user = userEvent.setup()
    function Pagina({ abierto }) {
      return (
        <>
          <button>Abrir</button>
          <Modal isOpen={abierto} onClose={() => {}} type="confirm" message="¿Seguro?" onConfirm={() => {}} />
        </>
      )
    }
    const { rerender } = render(<Pagina abierto={false} />)
    const abrir = screen.getByRole('button', { name: 'Abrir' })
    abrir.focus()
    rerender(<Pagina abierto />)
    const dialogo = screen.getByRole('dialog')
    expect(dialogo).toContainElement(document.activeElement)
    const confirmar = screen.getByRole('button', { name: 'Confirmar' })
    confirmar.focus()
    await user.tab()
    expect(dialogo).toContainElement(document.activeElement)
    expect(document.activeElement).not.toBe(confirmar)
    await user.tab({ shift: true })
    expect(document.activeElement).toBe(confirmar)
    rerender(<Pagina abierto={false} />)
    expect(abrir).toHaveFocus()
  })
})
