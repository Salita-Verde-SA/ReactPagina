import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

let usuarioActual
let itemsCarrito = []
const eventos = {
  a: { id: 'a', titulo: 'Peña Córdoba', fechaEvento: '2099-09-14T22:00:00', imagenPortada: '/img/a.png' },
  b: { id: 'b', titulo: 'Techno Night', fechaEvento: '2099-09-20T23:00:00', imagenPortada: '/img/b.png' },
}

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ usuario: usuarioActual, autenticado: Boolean(usuarioActual) }),
}))
vi.mock('../../services/carritoLocal', () => ({ leer: () => itemsCarrito }))
vi.mock('../../services/eventosService', () => ({ obtenerEvento: (id) => Promise.resolve(eventos[id]) }))

import TusPlanes from './TusPlanes'

const renderPlanes = () => render(<MemoryRouter><TusPlanes /></MemoryRouter>)

beforeEach(() => {
  usuarioActual = { id: 'u1', roles: ['USER'] }
  itemsCarrito = []
})

describe('TusPlanes', () => {
  it('anónimo: invita a iniciar sesión', () => {
    usuarioActual = null
    renderPlanes()
    expect(screen.getByRole('link', { name: /iniciá sesión/i })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('link', { name: /crear/i })).not.toBeInTheDocument()
  })

  it('usuario sin planes: dos filas de acción y sin "+ Crear"', () => {
    renderPlanes()
    expect(screen.getByRole('link', { name: /armá tu primera salida/i })).toHaveAttribute('href', '/buscar')
    expect(screen.getByRole('link', { name: /encontrá a tu gente/i })).toHaveAttribute('href', '/amigos')
    expect(screen.queryByRole('link', { name: /\+ crear/i })).not.toBeInTheDocument()
  })

  it('gerente: ve "+ Crear" hacia /crear-evento-boliche', () => {
    usuarioActual = { id: 'u1', roles: ['USER', 'GERENTE'] }
    renderPlanes()
    expect(screen.getByRole('link', { name: /\+ crear/i })).toHaveAttribute('href', '/crear-evento-boliche')
  })

  it('con planes: lista los eventos, el primero activo, y oculta las filas de invitación', async () => {
    itemsCarrito = [
      { publicacionId: 'b', tipoEntrada: 'G', cantidad: 1 },
      { publicacionId: 'a', tipoEntrada: 'G', cantidad: 2 },
    ]
    renderPlanes()
    const primero = await screen.findByRole('link', { name: /peña córdoba/i })
    expect(primero).toHaveAttribute('href', '/evento/a')
    expect(primero).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: /techno night/i })).not.toHaveAttribute('aria-current')
    expect(screen.queryByRole('link', { name: /armá tu primera salida/i })).not.toBeInTheDocument()
  })
})
