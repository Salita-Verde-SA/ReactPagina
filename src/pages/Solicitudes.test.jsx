import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/UserService', () => ({
  UserService: {
    solicitudesRecibidas: vi.fn(), solicitudesEnviadas: vi.fn(), aceptar: vi.fn(), rechazar: vi.fn(),
    dejarDeSeguir: vi.fn(), relacion: vi.fn(), seguir: vi.fn(),
  },
}))
vi.mock('../services/api', () => ({ construirUrl: (r) => `/api${r}` }))

import { UserService } from '../services/UserService'
import { ConfirmarProvider } from '../components/feedback/Confirmar'
import { ToastProvider } from '../components/feedback/Toast'
import Solicitudes from './Solicitudes'

const solicitud = (id, username, extra = {}) => ({
  id, creada: '2026-11-21T12:00:00Z',
  usuario: { id: `u-${id}`, username, nombre: username.toUpperCase(), apellido: '', fotoPerfil: '', privada: false, ...extra },
})
const pagina = (contenido, pag = 0, total = 1) => ({ contenido, pagina: pag, tamanio: 12, totalElementos: contenido.length, totalPaginas: total })

function renderPagina() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <Solicitudes />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
  UserService.solicitudesRecibidas.mockResolvedValue(pagina([solicitud('s1', 'ana'), solicitud('s2', 'beto')]))
  UserService.solicitudesEnviadas.mockResolvedValue(pagina([solicitud('s3', 'carla', { privada: true })]))
})

describe('Solicitudes', () => {
  it('tiene un único h1, las pestañas de conexiones con "Solicitudes" activa y Recibidas por defecto', async () => {
    renderPagina()
    expect(await screen.findByRole('heading', { level: 1, name: 'Solicitudes' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Solicitudes', selected: true })).toHaveAttribute('href', '/solicitudes')
    expect(screen.getByRole('tab', { name: 'Seguidores' })).toHaveAttribute('href', '/conexiones/seguidores')
    expect(screen.getByRole('tab', { name: 'Recibidas', selected: true })).toBeInTheDocument()
    expect(await screen.findByText('ANA')).toBeInTheDocument()
    expect(screen.getByText('BETO')).toBeInTheDocument()
  })

  it('Aceptar acepta la solicitud y ofrece "Seguir también"', async () => {
    UserService.aceptar.mockResolvedValue({})
    renderPagina()

    await userEvent.click(await screen.findByRole('button', { name: 'Aceptar solicitud de ANA' }))

    await waitFor(() => expect(UserService.aceptar).toHaveBeenCalledWith('s1'))
    expect(await screen.findByRole('button', { name: 'Seguir también a ANA' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aceptar solicitud de ANA' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aceptar solicitud de BETO' })).toBeInTheDocument()
  })

  it('Eliminar rechaza la solicitud y la saca de la lista', async () => {
    UserService.rechazar.mockResolvedValue({})
    renderPagina()

    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar solicitud de BETO' }))

    await waitFor(() => expect(UserService.rechazar).toHaveBeenCalledWith('s2'))
    await waitFor(() => expect(screen.queryByText('BETO')).not.toBeInTheDocument())
  })

  it('un 409 al aceptar avisa que ya no está pendiente y quita la fila', async () => {
    UserService.aceptar.mockRejectedValue(Object.assign(new Error('La solicitud ya no está pendiente'), { status: 409 }))
    renderPagina()

    await userEvent.click(await screen.findByRole('button', { name: 'Aceptar solicitud de ANA' }))

    expect(await screen.findByText('La solicitud ya no está pendiente')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('ANA')).not.toBeInTheDocument())
  })

  it('Enviadas lista las pendientes con Cancelar, que no pide confirmación', async () => {
    UserService.dejarDeSeguir.mockResolvedValue({ estado: 'NINGUNO' })
    renderPagina()

    await userEvent.click(await screen.findByRole('tab', { name: 'Enviadas' }))
    expect(await screen.findByText('CARLA')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar solicitud a CARLA' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(UserService.dejarDeSeguir).toHaveBeenCalledWith('u-s3'))
    await waitFor(() => expect(screen.queryByText('CARLA')).not.toBeInTheDocument())
  })

  it('vacío de recibidas y de enviadas explican qué son', async () => {
    UserService.solicitudesRecibidas.mockResolvedValue(pagina([]))
    UserService.solicitudesEnviadas.mockResolvedValue(pagina([]))
    renderPagina()

    expect(await screen.findByText('No tenés solicitudes pendientes.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Enviadas' }))
    expect(await screen.findByText('No enviaste solicitudes pendientes.')).toBeInTheDocument()
  })

  it('"Ver más" pagina las recibidas', async () => {
    UserService.solicitudesRecibidas
      .mockResolvedValueOnce(pagina([solicitud('s1', 'ana')], 0, 2))
      .mockResolvedValueOnce(pagina([solicitud('s2', 'beto')], 1, 2))
    renderPagina()

    await userEvent.click(await screen.findByRole('button', { name: 'Ver más' }))

    expect(await screen.findByText('BETO')).toBeInTheDocument()
    expect(UserService.solicitudesRecibidas).toHaveBeenLastCalledWith(1)
  })
})
