import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({
  apiFetch: vi.fn(),
  construirUrl: (ruta) => `/api${ruta}`,
}))
vi.mock('../services/UserService', () => ({
  UserService: { obtenerSeguidores: vi.fn(), obtenerSeguidos: vi.fn() },
}))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ usuario: { id: 'yo', username: 'yo' } }),
}))

import { apiFetch } from '../services/api'
import AmigosBusquedaySolicitudes from './AmigosBusquedaySolicitudes'

const PAGINA_VACIA = { contenido: [], pagina: 0, tamanio: 20, totalElementos: 0, totalPaginas: 0 }

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={['/amigos/busqueda']}>
      <AmigosBusquedaySolicitudes />
    </MemoryRouter>
  )
}

describe('AmigosBusquedaySolicitudes: búsqueda en el servidor', () => {
  beforeEach(() => {
    apiFetch.mockReset()
  })

  it('llama a /usuarios/buscar con el término codificado (ana p -> ana%20p)', async () => {
    apiFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve(PAGINA_VACIA) })
    renderPagina()

    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'ana p')

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/usuarios/buscar?q=ana%20p', expect.anything()), {
      timeout: 2000,
    })
    expect(apiFetch.mock.calls.some(([ruta]) => ruta === '/usuarios')).toBe(false)
  })

  it('codifica caracteres especiales (a&b=c)', async () => {
    apiFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve(PAGINA_VACIA) })
    renderPagina()

    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'a&b')

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/usuarios/buscar?q=a%26b', expect.anything()), {
      timeout: 2000,
    })
  })

  it('excluye al usuario actual de los resultados', async () => {
    apiFetch.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          contenido: [
            { id: 'yo', username: 'yoyo' },
            { id: 'u2', username: 'otroana' },
          ],
          pagina: 0,
          tamanio: 20,
          totalElementos: 2,
          totalPaginas: 1,
        }),
    })
    renderPagina()

    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'ot')

    expect(await screen.findByText('otroana', {}, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.queryByText('yoyo')).not.toBeInTheDocument()
  })

  it('no consulta al servidor con menos de 2 caracteres', async () => {
    apiFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve(PAGINA_VACIA) })
    renderPagina()

    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'a')
    await new Promise((r) => setTimeout(r, 800))

    expect(apiFetch.mock.calls.some(([ruta]) => String(ruta).startsWith('/usuarios/buscar'))).toBe(false)
  })

  it('si el servidor responde error no rompe y muestra lista vacía', async () => {
    apiFetch.mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve({ mensaje: 'No autenticado' }) })
    renderPagina()

    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'zzz')

    await waitFor(() => expect(apiFetch).toHaveBeenCalled(), { timeout: 2000 })
    expect(screen.queryByText('zzz', { selector: '.user-info span' })).not.toBeInTheDocument()
  })
})
