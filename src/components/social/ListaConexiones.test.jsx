import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/UserService', () => ({
  UserService: {
    seguidores: vi.fn(), seguidos: vi.fn(), quitarSeguidor: vi.fn(), relacion: vi.fn(),
    seguir: vi.fn(), dejarDeSeguir: vi.fn(), aceptar: vi.fn(), rechazar: vi.fn(),
  },
}))
vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))

import { UserService } from '../../services/UserService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import ListaConexiones from './ListaConexiones'

const persona = (id, extra = {}) => ({ id, username: `u${id}`, nombre: `Nombre${id}`, apellido: 'X', fotoPerfil: '', privada: false, ...extra })
const pagina = (contenido, pag = 0, total = 1) => ({ contenido, pagina: pag, tamanio: 2, totalElementos: contenido.length, totalPaginas: total })
const base = { siguiendo: false, solicitado: false, teSigue: false, mutuo: false, privada: false, solicitudRecibidaId: null }

function renderLista(props) {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <ListaConexiones usuarioId="dueno" tipo="seguidores" usuarioActualId="yo" {...props} />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
  UserService.relacion.mockResolvedValue(base)
})

describe('ListaConexiones', () => {
  it('lista seguidores con un botón de seguir por fila y candado en cuentas privadas', async () => {
    UserService.seguidores.mockResolvedValue(pagina([persona('1'), persona('2', { privada: true })]))
    renderLista()

    expect(await screen.findByText('Nombre1 X')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Seguir a Nombre1 X' })).toBeInTheDocument()
    expect(screen.getAllByLabelText('Cuenta privada')).toHaveLength(1)
    expect(UserService.seguidores).toHaveBeenCalledWith('dueno', 0)
  })

  it('usa la lista de seguidos cuando el tipo es seguidos', async () => {
    UserService.seguidos.mockResolvedValue(pagina([persona('1')]))
    renderLista({ tipo: 'seguidos' })
    expect(await screen.findByText('Nombre1 X')).toBeInTheDocument()
    expect(UserService.seguidos).toHaveBeenCalledWith('dueno', 0)
  })

  it('"Ver más" carga la página siguiente y desaparece en la última', async () => {
    UserService.seguidores
      .mockResolvedValueOnce(pagina([persona('1'), persona('2')], 0, 2))
      .mockResolvedValueOnce(pagina([persona('3')], 1, 2))
    renderLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Ver más' }))

    expect(await screen.findByText('Nombre3 X')).toBeInTheDocument()
    expect(screen.getByText('Nombre1 X')).toBeInTheDocument()
    expect(UserService.seguidores).toHaveBeenLastCalledWith('dueno', 1)
    expect(screen.queryByRole('button', { name: 'Ver más' })).not.toBeInTheDocument()
  })

  it('no ofrece seguir a uno mismo', async () => {
    UserService.seguidores.mockResolvedValue(pagina([persona('yo')]))
    renderLista()
    expect(await screen.findByText('Nombreyo X')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Seguir a/ })).not.toBeInTheDocument()
  })

  it('un 403 muestra el estado de cuenta privada y no una lista', async () => {
    UserService.seguidores.mockRejectedValue(Object.assign(new Error('Esta cuenta es privada'), { status: 403 }))
    renderLista()
    expect(await screen.findByText('Esta cuenta es privada')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('otros errores muestran un aviso con reintento', async () => {
    UserService.seguidores.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    renderLista()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    UserService.seguidores.mockResolvedValue(pagina([persona('1')]))
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Nombre1 X')).toBeInTheDocument()
  })

  it('estados vacíos según la lista y de quién sea', async () => {
    UserService.seguidores.mockResolvedValue(pagina([]))
    const { unmount } = renderLista({ propia: true })
    expect(await screen.findByText('Todavía no tenés seguidores.')).toBeInTheDocument()
    unmount()
    renderLista({ propia: false })
    expect(await screen.findByText('Aún no tiene seguidores.')).toBeInTheDocument()
  })

  it('en mis seguidores "Quitar" pide confirmación ("No le avisaremos") y recién ahí quita', async () => {
    UserService.seguidores.mockResolvedValue(pagina([persona('1')]))
    UserService.quitarSeguidor.mockResolvedValue(null)
    renderLista({ usuarioId: 'yo', propia: true })

    await userEvent.click(await screen.findByRole('button', { name: 'Quitar a Nombre1 X de tus seguidores' }))
    const dialogo = await screen.findByRole('dialog')
    expect(dialogo).toHaveTextContent('No le avisaremos')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(UserService.quitarSeguidor).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Quitar a Nombre1 X de tus seguidores' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Quitar' }))

    await waitFor(() => expect(UserService.quitarSeguidor).toHaveBeenCalledWith('1'))
    await waitFor(() => expect(screen.queryByText('Nombre1 X')).not.toBeInTheDocument())
  })

  it('si falla quitar el seguidor, la fila se queda y se avisa', async () => {
    UserService.seguidores.mockResolvedValue(pagina([persona('1')]))
    UserService.quitarSeguidor.mockRejectedValue(Object.assign(new Error('No se pudo'), { status: 400 }))
    renderLista({ usuarioId: 'yo', propia: true })

    await userEvent.click(await screen.findByRole('button', { name: 'Quitar a Nombre1 X de tus seguidores' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Quitar' }))

    expect(await screen.findByText('No se pudo')).toBeInTheDocument()
    expect(screen.getByText('Nombre1 X')).toBeInTheDocument()
  })

  it('"Quitar" no aparece en la lista de seguidos ni en listas ajenas', async () => {
    UserService.seguidos.mockResolvedValue(pagina([persona('1')]))
    renderLista({ tipo: 'seguidos', propia: true })
    await screen.findByText('Nombre1 X')
    expect(screen.queryByRole('button', { name: /Quitar a/ })).not.toBeInTheDocument()
  })
})
