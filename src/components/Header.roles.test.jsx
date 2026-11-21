import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

let usuarioActual

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ usuario: usuarioActual, autenticado: true, logout: vi.fn() }),
}))

vi.mock('../context/LocalidadContext', () => ({
  useLocalidad: () => ({
    localidadSeleccionada: 'CAPITAL',
    localidades: [{ id: 'CAPITAL', nombre: 'Capital' }],
    cambiarLocalidad: vi.fn(),
    cargando: false,
  }),
}))

import Header from './Header'

async function enlacesA(ruta) {
  const { container } = render(
    <MemoryRouter>
      <Header isDarkMode={true} toggleTheme={vi.fn()} />
    </MemoryRouter>
  )
  await userEvent.click(container.querySelector('button#usuario'))
  expect(screen.getByRole('menu')).toBeInTheDocument()
  return container.ownerDocument.querySelectorAll(`a[href="${ruta}"]`)
}

describe('Header: accesos por rol', () => {
  beforeEach(() => {
    usuarioActual = { id: 'u1', localidad: 'CAPITAL', fotoPerfil: '', roles: ['USER'] }
  })

  it('un gerente ve el link al panel del boliche', async () => {
    usuarioActual.roles = ['USER', 'GERENTE']
    expect((await enlacesA('/vista-admin-boliche')).length).toBeGreaterThan(0)
  })

  it('un usuario común no ve el link al panel del boliche ni al de la plataforma', async () => {
    expect(await enlacesA('/vista-admin-boliche')).toHaveLength(0)
    expect(document.querySelectorAll('a[href="/vista-administrador"]')).toHaveLength(0)
  })

  it('el campo legacy admin: true no da acceso', async () => {
    usuarioActual = { ...usuarioActual, admin: true, administradorId: 'a1' }
    expect(await enlacesA('/vista-admin-boliche')).toHaveLength(0)
  })

  it('un ADMIN ve el link al panel de la plataforma y no el del boliche', async () => {
    usuarioActual.roles = ['USER', 'ADMIN']
    expect((await enlacesA('/vista-administrador')).length).toBeGreaterThan(0)
    expect(document.querySelectorAll('a[href="/vista-admin-boliche"]')).toHaveLength(0)
  })
})
