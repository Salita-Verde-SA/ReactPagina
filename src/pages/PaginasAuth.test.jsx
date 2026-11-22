import { createElement } from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: vi.fn(), register: vi.fn(), registerAdmin: vi.fn() }),
}))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext({ showModal: vi.fn(), hideModal: vi.fn() }) }
})

import Registrarse from './Registrarse'
import RecuperarContrasena from './RecuperarContrasena'
import IniciarSesionAdmin from './IniciarSesionAdmin'
import RegistrarAdministrador from './RegistrarAdministrador'

function montar(Pagina) {
  return render(
    <MemoryRouter>
      {createElement(Pagina)}
    </MemoryRouter>
  )
}

describe.each([
  ['Registrarse', Registrarse],
  ['RecuperarContrasena', RecuperarContrasena],
  ['IniciarSesionAdmin', IniciarSesionAdmin],
  ['RegistrarAdministrador', RegistrarAdministrador],
])('%s: lenguaje del login', (_nombre, Pagina) => {
  it('usa el encabezado de solo logo con el h1 oculto para lectores', () => {
    const { container } = montar(Pagina)
    expect(container.querySelector('.ui-auth')).toHaveClass('ui-auth--logo')
    expect(container.querySelector('.ui-auth__cabecera--logo')).not.toBeNull()
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('solo-lectores')
  })

  it('la acción principal es un botón estilo salida con chevron', () => {
    const { container } = montar(Pagina)
    const salida = container.querySelector('form .ui-boton--salida')
    expect(salida).not.toBeNull()
    expect(salida.querySelector('.ui-boton__disco svg')).not.toBeNull()
  })
})

describe('Registrarse: pasos', () => {
  it('conserva el indicador de pasos y "Siguiente" usa estilo salida', () => {
    const { container } = montar(Registrarse)
    expect(container.querySelector('.ui-pasos')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toHaveClass('ui-boton--salida')
  })

  it('"Anterior" es secundario y no usa estilo salida', async () => {
    montar(Registrarse)
    await userEvent.type(screen.getByLabelText('Nombre'), 'Ana')
    await userEvent.type(screen.getByLabelText('Apellido'), 'Paz')
    await userEvent.type(screen.getByLabelText('Fecha de nacimiento'), '2000-01-01')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    const anterior = screen.getByRole('button', { name: 'Anterior' })
    expect(anterior).toHaveClass('ui-boton--secundario')
    expect(anterior).not.toHaveClass('ui-boton--salida')
  })
})
