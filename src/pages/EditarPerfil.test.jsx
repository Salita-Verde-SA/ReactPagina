import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/UserService', () => ({ UserService: { actualizarUsuario: vi.fn() } }))
vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { UserService } from '../services/UserService'
import { useAuth } from '../context/AuthContext'
import { ModalContext } from '../context/ModalContext'
import EditarPerfil from './EditarPerfil'

const showModal = vi.fn()
const actualizarUsuario = vi.fn()
const usuario = { id: 'u1', nombre: 'Ana', apellido: 'Paz', email: 'ana@mail.com', localidad: 'MAIPU', roles: ['USER'] }

function renderPagina() {
  return render(
    <MemoryRouter>
      <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
        <EditarPerfil />
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  showModal.mockReset()
  actualizarUsuario.mockReset()
  UserService.actualizarUsuario.mockReset().mockResolvedValue({ ...usuario, nombre: 'Anita' })
  useAuth.mockReturnValue({ usuario, actualizarUsuario })
})

describe('EditarPerfil', () => {
  it('precarga nombre, apellido y email del usuario autenticado', () => {
    renderPagina()
    expect(screen.getByLabelText(/Nombre/)).toHaveValue('Ana')
    expect(screen.getByLabelText(/Apellido/)).toHaveValue('Paz')
    expect(screen.getByLabelText(/Correo/)).toHaveValue('ana@mail.com')
    expect(screen.queryByDisplayValue('usuario@ejemplo.com')).not.toBeInTheDocument()
  })

  it('guardar envía la actualización propia, actualiza el AuthContext y muestra un modal de éxito', async () => {
    const user = userEvent.setup()
    renderPagina()
    const nombre = screen.getByLabelText(/Nombre/)
    await user.clear(nombre)
    await user.type(nombre, 'Anita')
    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    await waitFor(() => expect(UserService.actualizarUsuario).toHaveBeenCalledTimes(1))
    expect(UserService.actualizarUsuario).toHaveBeenCalledWith('u1', {
      nombre: 'Anita', apellido: 'Paz', email: 'ana@mail.com',
    })
    await waitFor(() => expect(actualizarUsuario).toHaveBeenCalledWith({ ...usuario, nombre: 'Anita' }))
    expect(showModal).toHaveBeenCalledWith('Perfil Actualizado', expect.any(String), 'success')
  })

  it('cambiar el email se envía en el cuerpo', async () => {
    const user = userEvent.setup()
    renderPagina()
    const email = screen.getByLabelText(/Correo/)
    await user.clear(email)
    await user.type(email, 'nuevo@mail.com')
    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }))
    await waitFor(() => expect(UserService.actualizarUsuario).toHaveBeenCalled())
    expect(UserService.actualizarUsuario.mock.calls[0][1].email).toBe('nuevo@mail.com')
  })

  it('409: muestra el error del servidor, conserva lo escrito y no actualiza el usuario', async () => {
    UserService.actualizarUsuario.mockRejectedValue(
      Object.assign(new Error('El email ya está registrado'), { status: 409 })
    )
    const user = userEvent.setup()
    renderPagina()
    const email = screen.getByLabelText(/Correo/)
    await user.clear(email)
    await user.type(email, 'repetido@mail.com')
    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    await waitFor(() => expect(showModal).toHaveBeenCalledWith('Error', 'El email ya está registrado', 'error'))
    expect(screen.getByLabelText(/Correo/)).toHaveValue('repetido@mail.com')
    expect(actualizarUsuario).not.toHaveBeenCalled()
  })
})
