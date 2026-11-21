import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

const login = vi.fn()
const showModal = vi.fn()
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login }) }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { ModalContext } from '../context/ModalContext'
import IniciarSesionAdmin from './IniciarSesionAdmin'

function renderPagina() {
  return render(
    <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
      <MemoryRouter initialEntries={['/login-admin']}>
        <Routes>
          <Route path="/login-admin" element={<IniciarSesionAdmin />} />
          <Route path="/vista-admin-boliche" element={<p>panel</p>} />
        </Routes>
      </MemoryRouter>
    </ModalContext.Provider>
  )
}

beforeEach(() => {
  login.mockReset().mockResolvedValue({ exito: true })
  showModal.mockReset()
})

describe('IniciarSesionAdmin', () => {
  it('tiene un único h1 y un único botón primario', () => {
    renderPagina()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Acceso administrador')
    expect(document.querySelectorAll('form .ui-boton--primario')).toHaveLength(1)
  })

  it('con campos vacíos marca los errores y no llama a login', async () => {
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: 'Acceder' }))
    expect(screen.getByLabelText('Usuario')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('aria-invalid', 'true')
    expect(login).not.toHaveBeenCalled()
  })

  it('con datos válidos inicia sesión y navega al panel del gerente', async () => {
    renderPagina()
    await userEvent.type(screen.getByLabelText('Usuario'), 'gerente')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave1234')
    await userEvent.click(screen.getByRole('button', { name: 'Acceder' }))
    await waitFor(() => expect(login).toHaveBeenCalledWith('gerente', 'clave1234'))
    expect(await screen.findByText('panel')).toBeInTheDocument()
  })

  it('si el login falla muestra el error y no navega', async () => {
    login.mockResolvedValue({ exito: false, mensaje: 'Credenciales inválidas' })
    renderPagina()
    await userEvent.type(screen.getByLabelText('Usuario'), 'g')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Acceder' }))
    await waitFor(() => expect(showModal).toHaveBeenCalled())
    expect(screen.queryByText('panel')).toBeNull()
  })
})
