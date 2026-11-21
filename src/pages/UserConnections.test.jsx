import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../services/UserService', () => ({
  UserService: { obtenerUsuarioPorUsername: vi.fn(), obtenerSeguidores: vi.fn(), obtenerSeguidos: vi.fn() },
}))
vi.mock('../services/api', () => ({ apiFetch: vi.fn(), construirUrl: (r) => `/api${r}` }))
const AUTH = { usuario: { id: 'yo', username: 'yo' } }
vi.mock('../context/AuthContext', () => ({ useAuth: () => AUTH }))

import { UserService } from '../services/UserService'
import { apiFetch } from '../services/api'
import UserConnections from './UserConnections'

const ana = { id: 'u2', username: 'ana', nombre: 'Ana', apellido: 'Pérez' }
const luna = { id: 'u3', username: 'luna', nombre: 'Luna', apellido: 'Paz' }

function renderPagina(ruta) {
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
  apiFetch.mockReset().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
  UserService.obtenerUsuarioPorUsername.mockReset().mockResolvedValue(ana)
  UserService.obtenerSeguidores.mockReset().mockResolvedValue([luna])
  UserService.obtenerSeguidos.mockReset().mockResolvedValue([])
})

describe('UserConnections', () => {
  it('muestra un único h1, el enlace de vuelta al perfil y las pestañas como enlaces', async () => {
    renderPagina('/perfil/ana/seguidores')
    expect(await screen.findByRole('heading', { level: 1, name: /Conexiones de Ana Pérez/ })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('link', { name: /Volver al perfil/ })).toHaveAttribute('href', '/perfil/ana')
    expect(screen.getByRole('tab', { name: 'Seguidores' })).toHaveAttribute('href', '/perfil/ana/seguidores')
    expect(screen.getByRole('tab', { name: 'Siguiendo' })).toHaveAttribute('href', '/perfil/ana/seguidos')
  })

  it('/perfil/ana/seguidos deja "Siguiendo" seleccionado y consulta los seguidos', async () => {
    renderPagina('/perfil/ana/seguidos')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByRole('tab', { name: 'Siguiendo' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Seguidores' })).toHaveAttribute('aria-selected', 'false')
    await waitFor(() => expect(UserService.obtenerSeguidos).toHaveBeenCalledWith('u2'))
  })

  it('cada conexión es una FilaUsuario con enlace al perfil y la acción Seguir', async () => {
    renderPagina('/perfil/ana/seguidores')
    expect(await screen.findByText('Luna Paz')).toBeInTheDocument()
    expect(screen.getByText('@luna')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Luna Paz/ })).toHaveAttribute('href', '/perfil/luna')
    await userEvent.click(screen.getByRole('button', { name: 'Seguir a Luna Paz' }))
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/usuarios/yo/seguir/u3', expect.objectContaining({ method: 'POST' }))
    )
  })

  it('con la lista vacía muestra un estado vacío', async () => {
    renderPagina('/perfil/ana/seguidos')
    expect(await screen.findByText('Aún no sigue a nadie.')).toBeInTheDocument()
  })

  it('mientras carga muestra un esqueleto anunciado', async () => {
    UserService.obtenerSeguidores.mockReturnValue(new Promise(() => {}))
    renderPagina('/perfil/ana/seguidores')
    await waitFor(() => expect(UserService.obtenerSeguidores).toHaveBeenCalled())
    expect(screen.getByRole('status', { name: /Cargando/ })).toBeInTheDocument()
  })

  it('un usuario inexistente redirige a /404', async () => {
    UserService.obtenerUsuarioPorUsername.mockRejectedValue(new Error('x'))
    renderPagina('/perfil/nadie/seguidores')
    expect(await screen.findByText('no encontrado')).toBeInTheDocument()
  })
})
