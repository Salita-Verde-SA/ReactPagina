import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../services/UserService', () => ({
  UserService: { obtenerUsuarioPorUsername: vi.fn(), contarSeguidoresYSeguidos: vi.fn() },
}))
vi.mock('../services/api', () => ({ apiFetch: vi.fn(), construirUrl: (r) => `/api${r}` }))
vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { UserService } from '../services/UserService'
import { apiFetch } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { ModalContext } from '../context/ModalContext'
import UserProfile from './UserProfile'

const yo = { id: 'u1', username: 'yo', roles: ['USER'] }
const ana = { id: 'u2', username: 'ana', nombre: 'Ana', apellido: 'Pérez', fotoPerfil: '', roles: ['USER'], cantidadEventosAsistidos: 2 }

const respuesta = (valor, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(valor) })

function renderPagina(ruta = '/perfil/ana') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <ModalContext.Provider value={{ showModal: vi.fn(), hideModal: vi.fn() }}>
        <Routes>
          <Route path="/perfil/:username" element={<UserProfile />} />
          <Route path="/404" element={<p>no encontrado</p>} />
        </Routes>
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  useAuth.mockReturnValue({ usuario: yo })
  UserService.obtenerUsuarioPorUsername.mockReset().mockResolvedValue(ana)
  UserService.contarSeguidoresYSeguidos.mockReset().mockResolvedValue({ seguidores: 5, siguiendo: 3 })
  apiFetch.mockReset().mockImplementation((ruta, opciones) => {
    if (ruta.includes('/sigue-a/')) return respuesta(false)
    if (opciones?.method === 'POST') return respuesta({})
    return respuesta(null)
  })
})

describe('Perfil ajeno', () => {
  it('muestra h1 con el nombre, @usuario y avatar con iniciales si no hay foto', async () => {
    renderPagina()
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('@ana')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Ana Pérez' })).toHaveTextContent('AP')
  })

  it('los contadores enlazan a las pestañas del perfil', async () => {
    renderPagina()
    expect(await screen.findByRole('link', { name: /5\s*Seguidores/ })).toHaveAttribute('href', '/perfil/ana/seguidores')
    expect(screen.getByRole('link', { name: /3\s*Siguiendo/ })).toHaveAttribute('href', '/perfil/ana/seguidos')
  })

  it('pulsar "Seguir" llama al mismo servicio y pasa a "Siguiendo"', async () => {
    renderPagina()
    const boton = await screen.findByRole('button', { name: 'Seguir a Ana Pérez' })
    await userEvent.click(boton)
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/usuarios/u1/seguir/u2', expect.objectContaining({ method: 'POST' }))
    )
    expect(await screen.findByRole('button', { name: 'Siguiendo a Ana Pérez' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('link', { name: /6\s*Seguidores/ })).toBeInTheDocument()
  })

  it('si ya la sigue arranca en "Siguiendo" y al pulsar deja de seguir', async () => {
    apiFetch.mockImplementation((ruta, opciones) => {
      if (ruta.includes('/sigue-a/')) return respuesta(true)
      if (opciones?.method === 'POST') return respuesta({})
      return respuesta(null)
    })
    renderPagina()
    const boton = await screen.findByRole('button', { name: 'Siguiendo a Ana Pérez' })
    await userEvent.click(boton)
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/usuarios/u1/dejar-seguir/u2', expect.objectContaining({ method: 'POST' }))
    )
    expect(await screen.findByRole('button', { name: 'Seguir a Ana Pérez' })).toBeInTheDocument()
  })

  it('mientras sigue, el botón queda en estado cargando', async () => {
    let resolver
    apiFetch.mockImplementation((ruta, opciones) => {
      if (ruta.includes('/sigue-a/')) return respuesta(false)
      if (opciones?.method === 'POST') return new Promise((r) => { resolver = r })
      return respuesta(null)
    })
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Seguir a Ana Pérez' }))
    expect(await screen.findByRole('button', { name: /Actualizando/ })).toBeDisabled()
    resolver({ ok: true, json: () => Promise.resolve({}) })
    expect(await screen.findByRole('button', { name: 'Siguiendo a Ana Pérez' })).toBeInTheDocument()
  })

  it('en el propio perfil no hay botón seguir', async () => {
    UserService.obtenerUsuarioPorUsername.mockResolvedValue({ ...ana, id: 'u1', username: 'yo' })
    renderPagina('/perfil/yo')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('button', { name: /Seguir a|Siguiendo a/ })).toBeNull()
  })

  it('un usuario inexistente redirige a /404', async () => {
    UserService.obtenerUsuarioPorUsername.mockRejectedValue(new Error('no existe'))
    renderPagina('/perfil/nadie')
    expect(await screen.findByText('no encontrado')).toBeInTheDocument()
  })

  it('mientras carga muestra un estado de carga anunciado', () => {
    UserService.obtenerUsuarioPorUsername.mockReturnValue(new Promise(() => {}))
    renderPagina()
    expect(screen.getByRole('status', { name: /Cargando perfil/ })).toBeInTheDocument()
  })
})
