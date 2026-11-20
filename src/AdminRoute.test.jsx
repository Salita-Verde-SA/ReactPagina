import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

let estadoAuth

vi.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => estadoAuth,
}))

import { AdminRoute } from './App'

function renderConRuta() {
  return render(
    <MemoryRouter initialEntries={['/vista-administrador']}>
      <Routes>
        <Route path="/" element={<div>Inicio</div>} />
        <Route path="/login" element={<div>Login</div>} />
        <Route
          path="/vista-administrador"
          element={
            <AdminRoute>
              <div>Panel de la plataforma</div>
            </AdminRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  )
}

describe('AdminRoute', () => {
  beforeEach(() => {
    estadoAuth = { cargando: false, autenticado: true, usuario: null }
  })

  it('redirige a / a un usuario USER', () => {
    estadoAuth.usuario = { id: 'u1', roles: ['USER'] }
    renderConRuta()
    expect(screen.getByText('Inicio')).toBeInTheDocument()
    expect(screen.queryByText('Panel de la plataforma')).not.toBeInTheDocument()
  })

  it('redirige a / a un gerente (GERENTE no es ADMIN)', () => {
    estadoAuth.usuario = { id: 'u1', roles: ['USER', 'GERENTE'] }
    renderConRuta()
    expect(screen.getByText('Inicio')).toBeInTheDocument()
  })

  it('ignora el campo legacy admin: true', () => {
    estadoAuth.usuario = { id: 'u1', admin: true, roles: ['USER'] }
    renderConRuta()
    expect(screen.getByText('Inicio')).toBeInTheDocument()
  })

  it('renderiza los hijos a un ADMIN', () => {
    estadoAuth.usuario = { id: 'u1', roles: ['USER', 'ADMIN'] }
    renderConRuta()
    expect(screen.getByText('Panel de la plataforma')).toBeInTheDocument()
  })

  it('redirige a /login si no está autenticado', () => {
    estadoAuth = { cargando: false, autenticado: false, usuario: null }
    renderConRuta()
    expect(screen.getByText('Login')).toBeInTheDocument()
  })
})
