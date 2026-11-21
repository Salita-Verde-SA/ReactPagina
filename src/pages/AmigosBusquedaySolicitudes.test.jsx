import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/UserService', () => ({
  UserService: { buscar: vi.fn(), seguidores: vi.fn(), seguidos: vi.fn(), relacion: vi.fn(), seguir: vi.fn(), dejarDeSeguir: vi.fn() },
}))
// Objeto estable: un usuario nuevo en cada render reiniciaría los efectos que dependen de él.
const AUTH = { usuario: { id: 'yo', username: 'yo' } }
vi.mock('../context/AuthContext', () => ({ useAuth: () => AUTH }))

import { UserService } from '../services/UserService'
import AmigosBusquedaySolicitudes from './AmigosBusquedaySolicitudes'

const pagina = (contenido) => ({ contenido, pagina: 0, tamanio: 12, totalElementos: contenido.length, totalPaginas: 1 })
const persona = (id, extra = {}) => ({ id, username: `u${id}`, nombre: `Nombre${id}`, apellido: '', fotoPerfil: '', privada: false, ...extra })
const base = { siguiendo: false, solicitado: false, teSigue: false, mutuo: false, privada: false, solicitudRecibidaId: null }

function renderPagina(ruta = '/conexiones/busqueda') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <AmigosBusquedaySolicitudes />
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
  UserService.buscar.mockResolvedValue(pagina([]))
  UserService.relacion.mockResolvedValue(base)
})

describe('AmigosBusquedaySolicitudes', () => {
  it('muestra las cuatro pestañas: Buscar, Seguidores, Siguiendo y Solicitudes (enlace)', () => {
    renderPagina()
    expect(screen.getByRole('tab', { name: 'Buscar', selected: true })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Seguidores' })).toHaveAttribute('href', '/conexiones/seguidores')
    expect(screen.getByRole('tab', { name: 'Siguiendo' })).toHaveAttribute('href', '/conexiones/seguidos')
    expect(screen.getByRole('tab', { name: 'Solicitudes' })).toHaveAttribute('href', '/solicitudes')
  })

  it('busca en el servidor con el término (sin llamar con menos de 2 caracteres)', async () => {
    renderPagina()
    const campo = screen.getByPlaceholderText(/Buscar por nombre de usuario/i)
    await userEvent.type(campo, 'a')
    await new Promise((r) => setTimeout(r, 700))
    expect(UserService.buscar).not.toHaveBeenCalled()

    await userEvent.type(campo, 'na p')
    await waitFor(() => expect(UserService.buscar).toHaveBeenCalledWith('ana p'), { timeout: 2000 })
  })

  it('muestra tarjetas con candado en cuentas privadas, sin uno mismo, y botón de seguir', async () => {
    UserService.buscar.mockResolvedValue(pagina([persona('1'), persona('2', { privada: true }), persona('yo')]))
    renderPagina()
    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'nom')

    expect(await screen.findByText('Nombre1', {}, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.getAllByLabelText('Cuenta privada')).toHaveLength(1)
    expect(screen.queryByText('Nombreyo')).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Seguir a Nombre1' })).toBeInTheDocument()
  })

  it('sin resultados explica que no hay coincidencias', async () => {
    renderPagina()
    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'zz')
    expect(await screen.findByText(/No encontramos nada/, {}, { timeout: 2000 })).toBeInTheDocument()
  })

  it('un error de búsqueda se muestra, no queda mudo', async () => {
    UserService.buscar.mockRejectedValue(Object.assign(new Error('Fallo'), { status: 400 }))
    renderPagina()
    await userEvent.type(screen.getByPlaceholderText(/Buscar por nombre de usuario/i), 'zz')
    expect(await screen.findByRole('alert', {}, { timeout: 2000 })).toHaveTextContent('Fallo')
  })

  it('la pestaña Seguidores lista a mis seguidores con paginado del servidor', async () => {
    UserService.seguidores.mockResolvedValue(pagina([persona('7')]))
    renderPagina('/conexiones/seguidores')
    expect(await screen.findByText('Nombre7')).toBeInTheDocument()
    expect(UserService.seguidores).toHaveBeenCalledWith('yo', 0)
    expect(screen.queryByPlaceholderText(/Buscar por nombre de usuario/i)).not.toBeInTheDocument()
  })

  it('la pestaña Siguiendo lista a quienes sigo', async () => {
    UserService.seguidos.mockResolvedValue(pagina([persona('8')]))
    renderPagina('/conexiones/seguidos')
    expect(await screen.findByText('Nombre8')).toBeInTheDocument()
    expect(UserService.seguidos).toHaveBeenCalledWith('yo', 0)
  })
})
