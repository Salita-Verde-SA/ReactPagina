import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { useAuth } from '../context/AuthContext'
import { ModalContext } from '../context/ModalContext'
import CambiarContrasena from './CambiarContrasena'

const showModal = vi.fn()
const cambiarContrasena = vi.fn()

function renderPagina() {
  return render(
    <MemoryRouter>
      <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
        <CambiarContrasena />
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  showModal.mockReset()
  cambiarContrasena.mockReset().mockResolvedValue({ exito: true, mensaje: 'Listo' })
  useAuth.mockReturnValue({ cambiarContrasena })
})

async function completar(actual, nueva, confirmar) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Contraseña actual'), actual)
  await user.type(screen.getByLabelText('Nueva contraseña'), nueva)
  await user.type(screen.getByLabelText('Confirmar nueva contraseña'), confirmar)
  await user.click(screen.getByRole('button', { name: /Actualizar contraseña/ }))
}

describe('CambiarContrasena', () => {
  it('tiene un único h1, enlace de vuelta y un único botón primario', () => {
    const { container } = renderPagina()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('link', { name: /Volver a Configuración/ })).toHaveAttribute('href', '/configuracion')
    expect(container.querySelectorAll('.ui-boton--primario')).toHaveLength(1)
  })

  it('si la confirmación no coincide marca el campo con aria-invalid y no llama al servicio', async () => {
    renderPagina()
    await completar('Actual-123', 'Nueva-12345', 'Otra-12345')
    const confirmar = screen.getByLabelText('Confirmar nueva contraseña')
    expect(confirmar).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById(confirmar.getAttribute('aria-describedby'))).toHaveTextContent(/no coinciden/i)
    expect(cambiarContrasena).not.toHaveBeenCalled()
  })

  it('una contraseña nueva igual a la actual es un error del campo nueva', async () => {
    renderPagina()
    await completar('Misma-12345', 'Misma-12345', 'Misma-12345')
    expect(screen.getByLabelText('Nueva contraseña')).toHaveAttribute('aria-invalid', 'true')
    expect(cambiarContrasena).not.toHaveBeenCalled()
  })

  it('con datos válidos llama al servicio con actual y nueva, y limpia el formulario', async () => {
    renderPagina()
    await completar('Actual-123', 'Nueva-12345', 'Nueva-12345')
    await waitFor(() => expect(cambiarContrasena).toHaveBeenCalledWith('Actual-123', 'Nueva-12345'))
    await waitFor(() => expect(screen.getByLabelText('Nueva contraseña')).toHaveValue(''))
    expect(showModal).toHaveBeenCalled()
  })
})
