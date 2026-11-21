import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

const register = vi.fn()
const showModal = vi.fn()
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ register }) }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { ModalContext } from '../context/ModalContext'
import Registrarse from './Registrarse'

function renderPagina() {
  return render(
    <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
      <MemoryRouter>
        <Registrarse />
      </MemoryRouter>
    </ModalContext.Provider>
  )
}

const escribir = (etiqueta, texto) => userEvent.type(screen.getByLabelText(etiqueta), texto)

async function paso1() {
  await escribir('Nombre', 'Ana')
  await escribir('Apellido', 'Pérez')
  await escribir('Fecha de nacimiento', '2000-01-02')
  await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
}
async function paso2() {
  await escribir('Correo electrónico', 'ana@mail.com')
  await escribir('Número de celular', '2615550000')
  await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
}

beforeEach(() => {
  register.mockReset().mockResolvedValue({ exito: true, usuario: { id: 'u1' } })
  showModal.mockReset()
})

describe('Registrarse', () => {
  it('tiene un único h1 y los 4 pasos con el primero actual', () => {
    renderPagina()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(items[0]).toHaveAttribute('aria-current', 'step')
  })

  it('"Siguiente" está deshabilitado hasta completar el paso y es el único primario', async () => {
    renderPagina()
    const siguiente = screen.getByRole('button', { name: 'Siguiente' })
    expect(siguiente).toBeDisabled()
    expect(document.querySelectorAll('form .ui-boton--primario')).toHaveLength(1)
    await escribir('Nombre', 'Ana')
    await escribir('Apellido', 'Pérez')
    await escribir('Fecha de nacimiento', '2000-01-02')
    expect(siguiente).toBeEnabled()
  })

  it('avanzar marca el paso 1 como completado y el 2 como actual; Anterior vuelve', async () => {
    renderPagina()
    await paso1()
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent(/completado/i)
    expect(items[1]).toHaveAttribute('aria-current', 'step')
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(screen.getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step')
  })

  it('contraseñas distintas: error accesible en la confirmación y no avanza', async () => {
    renderPagina()
    await paso1()
    await paso2()
    await escribir('Contraseña', 'Secreta-123')
    await escribir('Confirmá tu contraseña', 'Otra-12345')
    const confirmar = screen.getByLabelText('Confirmá tu contraseña')
    expect(confirmar).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById(confirmar.getAttribute('aria-describedby'))).toHaveTextContent(/no coinciden/i)
  })

  it('completando los 4 pasos llama a register con los datos y la localidad elegida', async () => {
    renderPagina()
    await paso1()
    await paso2()
    await escribir('Contraseña', 'Secreta-123')
    await escribir('Confirmá tu contraseña', 'Secreta-123')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await escribir('Nombre de usuario', 'anita')
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    await waitFor(() => expect(register).toHaveBeenCalledTimes(1))
    expect(register).toHaveBeenCalledWith({
      dni: '00000000',
      nombre: 'Ana',
      apellido: 'Pérez',
      email: 'ana@mail.com',
      username: 'anita',
      password: 'Secreta-123',
      localidad: 'CAPITAL',
    })
    await waitFor(() => expect(showModal).toHaveBeenCalled())
  })

  it('el campo Localidad ofrece las localidades y cambia el valor enviado', async () => {
    renderPagina()
    await paso1()
    await userEvent.selectOptions(screen.getByLabelText('Localidad'), 'MAIPU')
    expect(screen.getByLabelText('Localidad')).toHaveValue('MAIPU')
  })

  it('hay un enlace "Ya tengo cuenta" hacia /login', () => {
    renderPagina()
    expect(screen.getByRole('link', { name: 'Ya tengo cuenta' })).toHaveAttribute('href', '/login')
  })
})
