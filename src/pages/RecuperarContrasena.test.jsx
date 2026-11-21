import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

const showModal = vi.fn()
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { ModalContext } from '../context/ModalContext'
import RecuperarContrasena from './RecuperarContrasena'

function renderPagina() {
  return render(
    <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
      <MemoryRouter>
        <RecuperarContrasena />
      </MemoryRouter>
    </ModalContext.Provider>
  )
}

describe('RecuperarContrasena', () => {
  it('tiene un único h1, un único primario y el enlace para volver al login', () => {
    renderPagina()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Recuperar contraseña')
    expect(document.querySelectorAll('form .ui-boton--primario')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Volver a iniciar sesión' })).toHaveAttribute('href', '/login')
  })

  it('sin correo marca el campo con aria-invalid y no avanza', async () => {
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }))
    const campo = screen.getByLabelText('Correo electrónico')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById(campo.getAttribute('aria-describedby'))).toBeInTheDocument()
  })

  it('con un correo válido pasa al mensaje de correo enviado', async () => {
    renderPagina()
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@mail.com')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Correo enviado' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('ana@mail.com')).toBeInTheDocument()
  })
})
