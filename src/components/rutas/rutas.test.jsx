import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

let estadoAuth

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => estadoAuth,
}))

import ProtectedRoute from './ProtectedRoute'
import GerenteRoute from './GerenteRoute'
import AdminRoute from './AdminRoute'

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <div data-testid="ubicacion">{pathname + search}</div>
}

function renderRuta(Guarda, entrada) {
  return render(
    <MemoryRouter initialEntries={[entrada]}>
      <Routes>
        <Route path="/" element={<div>Inicio</div>} />
        <Route path="/403" element={<div>Prohibido</div>} />
        <Route path="/vista-administrador" element={<div>Panel admin</div>} />
        <Route
          path="/login"
          element={
            <>
              <div>Login</div>
              <Ubicacion />
            </>
          }
        />
        <Route
          path="/protegida"
          element={
            <Guarda>
              <div>Contenido protegido</div>
            </Guarda>
          }
        />
      </Routes>
    </MemoryRouter>
  )
}

const usuarioCon = (...roles) => ({ id: 'u1', roles })

beforeEach(() => {
  estadoAuth = { cargando: false, autenticado: true, usuario: usuarioCon('USER') }
})

describe.each([
  ['ProtectedRoute', ProtectedRoute],
  ['GerenteRoute', GerenteRoute],
  ['AdminRoute', AdminRoute],
])('%s: estados comunes', (_nombre, Guarda) => {
  it('mientras carga muestra un indicador y no redirige ni renderiza hijos', () => {
    estadoAuth = { cargando: true, autenticado: false, usuario: null }
    renderRuta(Guarda, '/protegida')
    expect(screen.getByText(/cargando/i)).toBeInTheDocument()
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
    expect(screen.queryByText('Login')).not.toBeInTheDocument()
  })

  it('anónimo va a /login?redirect=<ruta> conservando la query', () => {
    estadoAuth = { cargando: false, autenticado: false, usuario: null }
    renderRuta(Guarda, '/protegida?x=1')
    expect(screen.getByText('Login')).toBeInTheDocument()
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=%2Fprotegida%3Fx%3D1')
  })
})

describe('ProtectedRoute', () => {
  it('deja pasar a cualquier usuario autenticado', () => {
    renderRuta(ProtectedRoute, '/protegida')
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })
})

describe('GerenteRoute', () => {
  it('USER autenticado va a /403', () => {
    renderRuta(GerenteRoute, '/protegida')
    expect(screen.getByText('Prohibido')).toBeInTheDocument()
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
    expect(screen.queryByText('Inicio')).not.toBeInTheDocument()
  })

  it('GERENTE pasa', () => {
    estadoAuth.usuario = usuarioCon('USER', 'GERENTE')
    renderRuta(GerenteRoute, '/protegida')
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })

  it('ADMIN sin GERENTE va a /vista-administrador (no pasa ni da 403)', () => {
    estadoAuth.usuario = usuarioCon('USER', 'ADMIN')
    renderRuta(GerenteRoute, '/protegida')
    expect(screen.getByText('Panel admin')).toBeInTheDocument()
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
    expect(screen.queryByText('Prohibido')).not.toBeInTheDocument()
  })

  it('ADMIN que además es GERENTE pasa', () => {
    estadoAuth.usuario = usuarioCon('USER', 'GERENTE', 'ADMIN')
    renderRuta(GerenteRoute, '/protegida')
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })

  it('ignora el campo legacy admin: true (va a /403)', () => {
    estadoAuth.usuario = { id: 'u1', admin: true, roles: ['USER'] }
    renderRuta(GerenteRoute, '/protegida')
    expect(screen.getByText('Prohibido')).toBeInTheDocument()
  })
})

describe('AdminRoute', () => {
  it('USER autenticado va a /403', () => {
    renderRuta(AdminRoute, '/protegida')
    expect(screen.getByText('Prohibido')).toBeInTheDocument()
  })

  it('GERENTE autenticado va a /403 (no es ADMIN)', () => {
    estadoAuth.usuario = usuarioCon('USER', 'GERENTE')
    renderRuta(AdminRoute, '/protegida')
    expect(screen.getByText('Prohibido')).toBeInTheDocument()
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
  })

  it('ADMIN pasa', () => {
    estadoAuth.usuario = usuarioCon('USER', 'ADMIN')
    renderRuta(AdminRoute, '/protegida')
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })
})
