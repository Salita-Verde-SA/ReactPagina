import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../services/notificacionesService', () => ({
  notificacionesService: { listar: vi.fn(), marcarLeidas: vi.fn(), noLeidas: vi.fn() },
}))
vi.mock('../services/UserService', () => ({
  UserService: { solicitudesRecibidas: vi.fn(), relacion: vi.fn(), seguir: vi.fn(), dejarDeSeguir: vi.fn() },
}))
vi.mock('../hooks/useNoLeidas', () => ({ avisarNoLeidas: vi.fn() }))

import { notificacionesService } from '../services/notificacionesService'
import { UserService } from '../services/UserService'
import { avisarNoLeidas } from '../hooks/useNoLeidas'
import { ConfirmarProvider } from '../components/feedback/Confirmar'
import { ToastProvider } from '../components/feedback/Toast'
import Notificaciones from './Notificaciones'

const actor = (id, extra = {}) => ({ id, username: `u${id}`, nombre: `Actor${id}`, apellido: '', fotoPerfil: '', privada: false, ...extra })
const notif = (id, tipo, leida = false, extra = {}) => ({
  id, tipo, leida, creada: new Date().toISOString(), solicitudId: null, actor: actor(id), ...extra,
})
const pagina = (contenido, pag = 0, total = 1) => ({ contenido, pagina: pag, tamanio: 12, totalElementos: contenido.length, totalPaginas: total })
const base = { siguiendo: false, solicitado: false, teSigue: true, mutuo: false, privada: false, solicitudRecibidaId: null }

function renderPagina() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <Notificaciones />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(notificacionesService).forEach((fn) => fn.mockReset())
  Object.values(UserService).forEach((fn) => fn.mockReset())
  avisarNoLeidas.mockReset()
  notificacionesService.listar.mockResolvedValue(pagina([]))
  notificacionesService.marcarLeidas.mockResolvedValue({ cantidad: 0 })
  UserService.solicitudesRecibidas.mockResolvedValue(pagina([]))
  UserService.relacion.mockResolvedValue(base)
})

describe('Notificaciones', () => {
  it('tiene un único h1', async () => {
    renderPagina()
    expect(await screen.findByRole('heading', { level: 1, name: 'Notificaciones' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('sin notificaciones muestra el vacío explicativo y no oculta la página', async () => {
    renderPagina()
    expect(await screen.findByText(/No tenés notificaciones por ahora/)).toBeInTheDocument()
    expect(notificacionesService.marcarLeidas).not.toHaveBeenCalled()
  })

  it('con solicitudes pendientes muestra la fila "Solicitudes de seguimiento" con la cantidad hacia /solicitudes', async () => {
    UserService.solicitudesRecibidas.mockResolvedValue({ ...pagina([]), totalElementos: 2 })
    renderPagina()
    const fila = await screen.findByRole('link', { name: /Solicitudes de seguimiento/ })
    expect(fila).toHaveAttribute('href', '/solicitudes')
    expect(fila).toHaveTextContent('2')
  })

  it('sin solicitudes pendientes no muestra esa fila', async () => {
    renderPagina()
    await screen.findByRole('heading', { level: 1 })
    await waitFor(() => expect(UserService.solicitudesRecibidas).toHaveBeenCalled())
    expect(screen.queryByRole('link', { name: /Solicitudes de seguimiento/ })).not.toBeInTheDocument()
  })

  it('muestra el texto según el tipo y el tiempo relativo', async () => {
    notificacionesService.listar.mockResolvedValue(
      pagina([notif('1', 'NUEVO_SEGUIDOR'), notif('2', 'SOLICITUD_ACEPTADA'), notif('3', 'SOLICITUD_RECIBIDA')])
    )
    renderPagina()
    expect(await screen.findByText(/empezó a seguirte/)).toBeInTheDocument()
    expect(screen.getByText(/aceptó tu solicitud/)).toBeInTheDocument()
    expect(screen.getByText(/quiere seguirte/)).toBeInTheDocument()
    expect(screen.getAllByText('ahora')).toHaveLength(3)
  })

  it('nuevo seguidor y solicitud aceptada solo muestran el botón de seguir, aunque esa persona tenga una solicitud pendiente mía', async () => {
    UserService.relacion.mockResolvedValue({ ...base, solicitudRecibidaId: 'sol-9' })
    notificacionesService.listar.mockResolvedValue(pagina([notif('1', 'NUEVO_SEGUIDOR'), notif('2', 'SOLICITUD_ACEPTADA')]))
    renderPagina()
    expect(await screen.findByRole('button', { name: 'Seguir también a Actor1' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Seguir también a Actor2' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Aceptar solicitud/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Eliminar solicitud/ })).not.toBeInTheDocument()
  })

  it('solicitud aceptada con el estado Siguiendo / Solicitado muestra solo ese botón', async () => {
    UserService.relacion.mockImplementation(async (id) =>
      id === '1' ? { ...base, siguiendo: true, solicitudRecibidaId: 'x' } : { ...base, solicitado: true, solicitudRecibidaId: 'y' }
    )
    notificacionesService.listar.mockResolvedValue(pagina([notif('1', 'SOLICITUD_ACEPTADA'), notif('2', 'NUEVO_SEGUIDOR')]))
    renderPagina()
    expect(await screen.findByRole('button', { name: /Siguiendo a Actor1|Dejar de seguir a Actor1/ })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /Solicitado|Cancelar solicitud/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Aceptar solicitud|Eliminar solicitud/ })).not.toBeInTheDocument()
  })

  it('"quiere seguirte" con solicitud pendiente sí ofrece Aceptar y Eliminar', async () => {
    UserService.relacion.mockResolvedValue({ ...base, teSigue: false, solicitudRecibidaId: 'sol-3' })
    notificacionesService.listar.mockResolvedValue(pagina([notif('3', 'SOLICITUD_RECIBIDA')]))
    renderPagina()
    expect(await screen.findByRole('button', { name: 'Aceptar solicitud de Actor3' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Eliminar solicitud de Actor3' })).toBeInTheDocument()
  })

  it('"quiere seguirte" ya respondida (sin solicitud pendiente) no ofrece Aceptar ni Eliminar', async () => {
    UserService.relacion.mockResolvedValue({ ...base, solicitudRecibidaId: null })
    notificacionesService.listar.mockResolvedValue(pagina([notif('3', 'SOLICITUD_RECIBIDA')]))
    renderPagina()
    expect(await screen.findByRole('button', { name: /Seguir/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Aceptar solicitud|Eliminar solicitud/ })).not.toBeInTheDocument()
  })

  it('las acciones van en su propio bloque (debajo del texto en angosto) y el avatar está en toda fila', async () => {
    notificacionesService.listar.mockResolvedValue(pagina([notif('1', 'NUEVO_SEGUIDOR'), notif('3', 'SOLICITUD_RECIBIDA')]))
    UserService.relacion.mockResolvedValue({ ...base, solicitudRecibidaId: 'sol-3' })
    const { container } = renderPagina()
    await screen.findByRole('button', { name: 'Seguir también a Actor1' })
    const filas = container.querySelectorAll('.notificacion')
    expect(filas).toHaveLength(2)
    const conAcciones = filas[0]
    expect(conAcciones).toHaveClass('notificacion--con-acciones')
    const acciones = conAcciones.querySelector('.notificacion__acciones')
    expect(acciones).not.toBeNull()
    expect(conAcciones.querySelector('.notificacion__id').contains(acciones)).toBe(false)
    expect(filas[1].querySelector('.notificacion__acciones')).not.toBeNull()
    filas.forEach((fila) => expect(fila.querySelector('.notificacion__id .ui-avatar')).not.toBeNull())
  })

  it('marca como leídas las visibles sin leer y actualiza la campana', async () => {
    notificacionesService.listar.mockResolvedValue(
      pagina([notif('1', 'NUEVO_SEGUIDOR', false), notif('2', 'NUEVO_SEGUIDOR', true), notif('3', 'NUEVO_SEGUIDOR', false)])
    )
    notificacionesService.marcarLeidas.mockResolvedValue({ cantidad: 0 })
    renderPagina()

    await waitFor(() => expect(notificacionesService.marcarLeidas).toHaveBeenCalledWith(['1', '3']))
    await waitFor(() => expect(avisarNoLeidas).toHaveBeenCalledWith(0))
  })

  it('no vuelve a marcar las que ya están leídas', async () => {
    notificacionesService.listar.mockResolvedValue(pagina([notif('1', 'NUEVO_SEGUIDOR', true)]))
    renderPagina()
    await screen.findByText(/empezó a seguirte/)
    expect(notificacionesService.marcarLeidas).not.toHaveBeenCalled()
  })

  it('las no leídas se distinguen (texto para lectores de pantalla)', async () => {
    notificacionesService.listar.mockResolvedValue(pagina([notif('1', 'NUEVO_SEGUIDOR', false)]))
    renderPagina()
    expect(await screen.findByText('Sin leer')).toBeInTheDocument()
  })

  it('un error de carga muestra un aviso con reintento', async () => {
    notificacionesService.listar.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    renderPagina()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})
