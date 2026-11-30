import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ConfirmarProvider } from '../components/feedback/Confirmar'

vi.mock('../services/UserService', () => ({ UserService: { actualizarUsuario: vi.fn(), quitarFotoPerfil: vi.fn() } }))
vi.mock('../components/ProfilePicModal.jsx', () => ({
  default: ({ isOpen, onSelect }) => (isOpen ? <button type="button" onClick={() => onSelect(new File(['x'], 'p.jpg'))}>elegir-archivo</button> : null),
}))
vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { UserService } from '../services/UserService'
import { useAuth } from '../hooks/useAuth'
import { ModalContext } from '../context/ModalContext'
import EditarPerfil from './EditarPerfil'

const showModal = vi.fn()
const actualizarUsuario = vi.fn()
const usuario = { id: 'u1', username: 'ana', nombre: 'Ana', apellido: 'Paz', email: 'ana@mail.com', localidad: 'MAIPU', roles: ['USER'], fotoPerfil: 'u.png', bio: 'Hola' }
const actualizarFotoPerfil = vi.fn()

function renderPagina() {
  return render(
    <MemoryRouter>
      <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
        <ConfirmarProvider>
          <EditarPerfil />
        </ConfirmarProvider>
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  showModal.mockReset()
  actualizarUsuario.mockReset()
  actualizarFotoPerfil.mockReset().mockResolvedValue({ exito: true })
  UserService.quitarFotoPerfil.mockReset().mockResolvedValue(undefined)
  UserService.actualizarUsuario.mockReset().mockResolvedValue({ ...usuario, nombre: 'Anita' })
  useAuth.mockReturnValue({ usuario, actualizarUsuario, actualizarFotoPerfil })
})

describe('EditarPerfil', () => {
  it('precarga nombre, apellido y email del usuario autenticado', () => {
    renderPagina()
    expect(screen.getByLabelText(/^Nombre/)).toHaveValue('Ana')
    expect(screen.getByLabelText(/Apellido/)).toHaveValue('Paz')
    expect(screen.getByLabelText(/Correo/)).toHaveValue('ana@mail.com')
    expect(screen.queryByDisplayValue('usuario@ejemplo.com')).not.toBeInTheDocument()
  })

  it('guardar envía la actualización propia, actualiza el AuthContext y muestra un modal de éxito', async () => {
    const user = userEvent.setup()
    renderPagina()
    const nombre = screen.getByLabelText(/^Nombre/)
    await user.clear(nombre)
    await user.type(nombre, 'Anita')
    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    await waitFor(() => expect(UserService.actualizarUsuario).toHaveBeenCalledTimes(1))
    expect(UserService.actualizarUsuario).toHaveBeenCalledWith('u1', {
      nombre: 'Anita', apellido: 'Paz', email: 'ana@mail.com', bio: 'Hola',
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

    await waitFor(() => expect(showModal).toHaveBeenCalledWith('Algo salió mal', 'El email ya está registrado', 'error'))
    expect(screen.getByLabelText(/Correo/)).toHaveValue('repetido@mail.com')
    expect(actualizarUsuario).not.toHaveBeenCalled()
  })

  describe('bio', () => {
    const campoBio = () => screen.getByLabelText('Bio')

    it('precarga la bio con contador y la guarda recortada', async () => {
      const user = userEvent.setup()
      renderPagina()
      expect(campoBio()).toHaveValue('Hola')
      expect(screen.getByText('4/160')).toBeInTheDocument()
      await user.clear(campoBio())
      await user.type(campoBio(), '  Nueva bio  ')
      await user.click(screen.getByRole('button', { name: /Guardar cambios/i }))
      await waitFor(() => expect(UserService.actualizarUsuario).toHaveBeenCalled())
      expect(UserService.actualizarUsuario.mock.calls[0][1].bio).toBe('Nueva bio')
    })

    it('el contador es en vivo y el tope duro es 160', async () => {
      const user = userEvent.setup()
      renderPagina()
      await user.clear(campoBio())
      await user.click(campoBio())
      await user.paste('a'.repeat(170))
      expect(campoBio().value).toHaveLength(160)
      expect(screen.getByText('160/160')).toBeInTheDocument()
      await user.type(campoBio(), 'b')
      expect(campoBio().value).toHaveLength(160)
    })

    it('la vista previa refleja lo escrito como texto (sin interpretar HTML)', async () => {
      const user = userEvent.setup()
      renderPagina()
      await user.clear(campoBio())
      await user.type(campoBio(), '<b>x</b>')
      expect(screen.getByTestId('bio-perfil')).toHaveTextContent('<b>x</b>')
      expect(document.querySelector('[data-testid="bio-perfil"] b')).toBeNull()
    })

    it('vaciar la bio la envía vacía', async () => {
      const user = userEvent.setup()
      renderPagina()
      await user.clear(campoBio())
      await user.click(screen.getByRole('button', { name: /Guardar cambios/i }))
      await waitFor(() => expect(UserService.actualizarUsuario).toHaveBeenCalled())
      expect(UserService.actualizarUsuario.mock.calls[0][1].bio).toBe('')
    })
  })

  describe('foto', () => {
    it('Cambiar foto abre el recorte y sube el archivo elegido', async () => {
      const user = userEvent.setup()
      renderPagina()
      await user.click(screen.getByRole('button', { name: 'Cambiar foto' }))
      await user.click(screen.getByRole('button', { name: 'elegir-archivo' }))
      await waitFor(() => expect(actualizarFotoPerfil).toHaveBeenCalledWith(expect.any(File)))
      expect(showModal).toHaveBeenCalledWith('Foto actualizada', expect.any(String), 'success')
    })

    it('Quitar foto pide confirmación y solo entonces llama al servicio', async () => {
      const user = userEvent.setup()
      renderPagina()
      await user.click(screen.getByRole('button', { name: 'Quitar foto' }))
      expect(UserService.quitarFotoPerfil).not.toHaveBeenCalled()
      await user.click(screen.getByRole('button', { name: 'Quitar' }))
      await waitFor(() => expect(UserService.quitarFotoPerfil).toHaveBeenCalledWith('u1'))
      await waitFor(() => expect(actualizarUsuario).toHaveBeenCalledWith({ ...usuario, fotoPerfil: '' }))
    })

    it('cancelar la confirmación no quita la foto', async () => {
      const user = userEvent.setup()
      renderPagina()
      await user.click(screen.getByRole('button', { name: 'Quitar foto' }))
      await user.click(screen.getByRole('button', { name: 'Cancelar' }))
      expect(UserService.quitarFotoPerfil).not.toHaveBeenCalled()
    })

    it('sin foto no se ofrece Quitar foto y el avatar muestra iniciales', () => {
      useAuth.mockReturnValue({ usuario: { ...usuario, fotoPerfil: '' }, actualizarUsuario, actualizarFotoPerfil })
      renderPagina()
      expect(screen.queryByRole('button', { name: 'Quitar foto' })).not.toBeInTheDocument()
      expect(screen.getAllByText('AP').length).toBeGreaterThan(0)
    })

    it('si el servidor falla al quitar, avisa y conserva la foto', async () => {
      UserService.quitarFotoPerfil.mockRejectedValue(new Error('boom'))
      const user = userEvent.setup()
      renderPagina()
      await user.click(screen.getByRole('button', { name: 'Quitar foto' }))
      await user.click(screen.getByRole('button', { name: 'Quitar' }))
      await waitFor(() => expect(showModal).toHaveBeenCalledWith('Algo salió mal', expect.any(String), 'error'))
      expect(actualizarUsuario).not.toHaveBeenCalled()
    })
  })
})
