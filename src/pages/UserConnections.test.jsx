import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/UserService', () => ({
  UserService: { perfilPorUsername: vi.fn(), seguidores: vi.fn(), seguidos: vi.fn(), relacion: vi.fn() },
}))
const AUTH = { usuario: { id: 'yo', username: 'yo' } }
vi.mock('../context/AuthContext', () => ({ useAuth: () => AUTH }))

import { UserService } from '../services/UserService'
import UserConnections from './UserConnections'

const ana = { id: 'u2', username: 'ana', nombre: 'Ana', apellido: 'Pérez', nivel: 'COMPLETO' }
const pagina = (contenido) => ({ contenido, pagina: 0, tamanio: 12, totalElementos: contenido.length, totalPaginas: 1 })
const base = { siguiendo: false, solicitado: false, teSigue: false, mutuo: false, privada: false, solicitudRecibidaId: null }

function renderPagina(ruta = '/perfil/ana/seguidores') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/perfil/:username/:tab" element={<UserConnections />} />
        <Route path="/404" element={<p>no encontrado</p>} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
  UserService.perfilPorUsername.mockResolvedValue(ana)
  UserService.relacion.mockResolvedValue(base)
  UserService.seguidores.mockResolvedValue(
    pagina([{ id: 'u3', username: 'beto', nombre: 'Beto', apellido: '', fotoPerfil: '', privada: false }])
  )
  UserService.seguidos.mockResolvedValue(pagina([]))
})

describe('UserConnections', () => {
  it('muestra el h1, las pestañas y los seguidores de ese perfil', async () => {
    renderPagina()
    expect(await screen.findByRole('heading', { level: 1, name: /Conexiones de Ana Pérez/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Seguidores', selected: true })).toBeInTheDocument()
    expect(await screen.findByText('Beto')).toBeInTheDocument()
    expect(UserService.seguidores).toHaveBeenCalledWith('u2', 0)
  })

  it('la pestaña seguidos usa la lista de seguidos y muestra el vacío ajeno', async () => {
    renderPagina('/perfil/ana/seguidos')
    expect(await screen.findByText('Aún no sigue a nadie.')).toBeInTheDocument()
  })

  it('con un perfil restringido no pide las listas y muestra el estado privado', async () => {
    UserService.perfilPorUsername.mockResolvedValue({ ...ana, nivel: 'RESTRINGIDO', privada: true })
    renderPagina()
    expect(await screen.findByText('Esta cuenta es privada')).toBeInTheDocument()
    expect(UserService.seguidores).not.toHaveBeenCalled()
  })

  it('un usuario inexistente va a /404', async () => {
    UserService.perfilPorUsername.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }))
    renderPagina('/perfil/nadie/seguidores')
    expect(await screen.findByText('no encontrado')).toBeInTheDocument()
  })
})
