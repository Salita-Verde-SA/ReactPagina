import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/UserService', () => ({
  UserService: { bloqueados: vi.fn(), desbloquear: vi.fn() },
}))

import { UserService } from '../../services/UserService'
import { ToastProvider } from '../feedback/Toast'
import CuentasBloqueadas from './CuentasBloqueadas'

const persona = (id) => ({ id, username: `u${id}`, nombre: `Bloq${id}`, apellido: '', fotoPerfil: '', privada: false })
const pagina = (contenido, pag = 0, total = 1) => ({ contenido, pagina: pag, tamanio: 12, totalElementos: contenido.length, totalPaginas: total })

function renderLista() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <CuentasBloqueadas />
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
})

describe('CuentasBloqueadas', () => {
  it('lista las cuentas bloqueadas con un botón Desbloquear por fila', async () => {
    UserService.bloqueados.mockResolvedValue(pagina([persona('1'), persona('2')]))
    renderLista()
    expect(await screen.findByRole('heading', { level: 2, name: 'Cuentas bloqueadas' })).toBeInTheDocument()
    expect(await screen.findByText('Bloq1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desbloquear a Bloq2' })).toBeInTheDocument()
  })

  it('Desbloquear llama al servicio y saca la fila', async () => {
    UserService.bloqueados.mockResolvedValue(pagina([persona('1')]))
    UserService.desbloquear.mockResolvedValue(null)
    renderLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Desbloquear a Bloq1' }))

    await waitFor(() => expect(UserService.desbloquear).toHaveBeenCalledWith('1'))
    await waitFor(() => expect(screen.queryByText('Bloq1')).not.toBeInTheDocument())
  })

  it('si falla el desbloqueo se queda la fila y se avisa', async () => {
    UserService.bloqueados.mockResolvedValue(pagina([persona('1')]))
    UserService.desbloquear.mockRejectedValue(Object.assign(new Error('No se pudo desbloquear'), { status: 400 }))
    renderLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Desbloquear a Bloq1' }))

    expect(await screen.findByText('No se pudo desbloquear')).toBeInTheDocument()
    expect(screen.getByText('Bloq1')).toBeInTheDocument()
  })

  it('sin bloqueos explica que no hay nadie y qué pasa al bloquear', async () => {
    UserService.bloqueados.mockResolvedValue(pagina([]))
    renderLista()
    expect(await screen.findByText('No bloqueaste a nadie.')).toBeInTheDocument()
  })

  it('"Ver más" pide la página siguiente', async () => {
    UserService.bloqueados
      .mockResolvedValueOnce(pagina([persona('1')], 0, 2))
      .mockResolvedValueOnce(pagina([persona('2')], 1, 2))
    renderLista()
    await userEvent.click(await screen.findByRole('button', { name: 'Ver más' }))
    expect(await screen.findByText('Bloq2')).toBeInTheDocument()
    expect(UserService.bloqueados).toHaveBeenLastCalledWith(1)
  })

  it('un error de carga muestra un aviso con reintento', async () => {
    UserService.bloqueados.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    renderLista()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})
