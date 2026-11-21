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
// Objeto estable: un usuario nuevo en cada render reiniciaría los efectos que dependen de él.
const AUTH = { usuario: { id: 'yo', username: 'yo' } }
vi.mock('../context/AuthContext', () => ({
  useAuth: () => AUTH,
}))

import { apiFetch } from '../services/api'
import { UserService } from '../services/UserService'
import AmigosBusquedaySolicitudes from './AmigosBusquedaySolicitudes'

const PAGINA_VACIA = { contenido: [], pagina: 0, tamanio: 20, totalElementos: 0, totalPaginas: 0 }

function renderPagina(ruta = '/amigos/busqueda') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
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
    expect(screen.queryByText('zzz', { selector: '.ui-fila-usuario__textos strong' })).not.toBeInTheDocument()
  })
})

describe('AmigosBusquedaySolicitudes: pestañas, filas y estados', () => {
  beforeEach(() => {
    apiFetch.mockReset()
    UserService.obtenerSeguidores.mockReset().mockResolvedValue([])
    UserService.obtenerSeguidos.mockReset().mockResolvedValue([])
  })

  it('tiene un único h1 y un Segmentado con las rutas /conexiones/* como enlaces', () => {
    renderPagina('/conexiones/seguidores')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('tab', { name: 'Buscar' })).toHaveAttribute('href', '/conexiones/busqueda')
    expect(screen.getByRole('tab', { name: 'Seguidores' })).toHaveAttribute('href', '/conexiones/seguidores')
    expect(screen.getByRole('tab', { name: 'Siguiendo' })).toHaveAttribute('href', '/conexiones/seguidos')
  })

  it.each([
    ['/conexiones/busqueda', 'Buscar'],
    ['/conexiones/seguidores', 'Seguidores'],
    ['/conexiones/seguidos', 'Siguiendo'],
  ])('en %s la pestaña "%s" está seleccionada', (ruta, nombre) => {
    renderPagina(ruta)
    expect(screen.getByRole('tab', { name: nombre })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getAllByRole('tab').filter((t) => t.getAttribute('aria-selected') === 'true')).toHaveLength(1)
  })

  it('al cargar seguidores muestra un esqueleto anunciado', async () => {
    UserService.obtenerSeguidores.mockReturnValue(new Promise(() => {}))
    renderPagina('/conexiones/seguidores')
    expect(await screen.findByRole('status', { name: /Cargando/ })).toBeInTheDocument()
  })

  it('sin seguidos muestra el estado vacío con una acción hacia la búsqueda', async () => {
    renderPagina('/conexiones/seguidos')
    expect(await screen.findByText(/Todavía no seguís a nadie/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buscar amigos' })).toHaveAttribute('href', '/conexiones/busqueda')
  })

  it('cada seguidor es una fila con avatar, nombre, @usuario y la acción Eliminar', async () => {
    UserService.obtenerSeguidores.mockResolvedValue([{ id: 'u9', username: 'luna', nombre: 'Luna', apellido: 'Paz' }])
    renderPagina('/conexiones/seguidores')
    expect(await screen.findByText('Luna Paz')).toBeInTheDocument()
    expect(screen.getByText('@luna')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Luna Paz' })).toHaveTextContent('LP')
    expect(screen.getByRole('link', { name: /Luna Paz/ })).toHaveAttribute('href', '/perfil/luna')
    expect(screen.getByRole('button', { name: /Eliminar seguidor/ })).toBeInTheDocument()
  })

  it('eliminar un seguidor llama al servicio y lo quita de la lista', async () => {
    UserService.obtenerSeguidores.mockResolvedValue([{ id: 'u9', username: 'luna' }])
    apiFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    renderPagina('/conexiones/seguidores')
    await userEvent.click(await screen.findByRole('button', { name: /Eliminar seguidor/ }))
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/usuarios/yo/eliminar-seguidor/u9', expect.objectContaining({ method: 'POST' }))
    )
    await waitFor(() => expect(screen.queryByText('@luna')).not.toBeInTheDocument())
  })

  it('en Siguiendo cada fila lleva BotonSeguir en estado siguiendo; pulsarlo deja de seguir', async () => {
    UserService.obtenerSeguidos.mockResolvedValue([{ id: 'u7', username: 'sol' }])
    apiFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    renderPagina('/conexiones/seguidos')
    const boton = await screen.findByRole('button', { name: 'Siguiendo a sol' })
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(boton)
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/usuarios/yo/dejar-seguir/u7', expect.objectContaining({ method: 'POST' }))
    )
  })

  it('la búsqueda mientras consulta muestra carga y sin resultados muestra el estado vacío', async () => {
    apiFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve(PAGINA_VACIA) })
    renderPagina()
    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'nadie')
    expect(await screen.findByText(/No encontramos nada con eso/, {}, { timeout: 3000 })).toBeInTheDocument()
  })
})
