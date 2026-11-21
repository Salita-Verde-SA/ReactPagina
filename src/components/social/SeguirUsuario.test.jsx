import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/UserService', () => ({
  UserService: { relacion: vi.fn(), seguir: vi.fn(), dejarDeSeguir: vi.fn(), aceptar: vi.fn(), rechazar: vi.fn() },
}))

import { UserService } from '../../services/UserService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import BotonSeguirUsuario from './SeguirUsuario'

const base = { siguiendo: false, solicitado: false, teSigue: false, mutuo: false, privada: false, solicitudRecibidaId: null }

function renderBoton(relacion, props = {}) {
  return render(
    <ToastProvider>
      <ConfirmarProvider>
        <BotonSeguirUsuario usuarioId="u2" nombre="Ana" relacionInicial={{ ...base, ...relacion }} {...props} />
      </ConfirmarProvider>
    </ToastProvider>
  )
}

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
})

describe('SeguirUsuario', () => {
  it('Seguir a una cuenta pública pasa a Siguiendo y avisa el cambio de seguidores', async () => {
    UserService.seguir.mockResolvedValue({ estado: 'SIGUIENDO' })
    const onDelta = vi.fn()
    renderBoton({}, { onDeltaSeguidores: onDelta })

    await userEvent.click(screen.getByRole('button', { name: 'Seguir a Ana' }))

    expect(await screen.findByRole('button', { name: 'Siguiendo a Ana' })).toBeInTheDocument()
    expect(UserService.seguir).toHaveBeenCalledWith('u2')
    expect(onDelta).toHaveBeenLastCalledWith(1)
  })

  it('a una cuenta privada pasa a Solicitado y no suma seguidores', async () => {
    UserService.seguir.mockResolvedValue({ estado: 'SOLICITADO' })
    const onDelta = vi.fn()
    renderBoton({ privada: true }, { onDeltaSeguidores: onDelta })

    await userEvent.click(screen.getByRole('button', { name: 'Seguir a Ana' }))

    expect(await screen.findByRole('button', { name: 'Solicitado a Ana' })).toBeInTheDocument()
    expect(onDelta).not.toHaveBeenCalledWith(1)
  })

  it('si la cuenta se volvió privada entre medio, el servidor manda: queda Solicitado', async () => {
    UserService.seguir.mockResolvedValue({ estado: 'SOLICITADO' })
    renderBoton({ privada: false })
    await userEvent.click(screen.getByRole('button', { name: 'Seguir a Ana' }))
    expect(await screen.findByRole('button', { name: 'Solicitado a Ana' })).toBeInTheDocument()
  })

  it('Seguir también cuando el otro ya me sigue', () => {
    renderBoton({ teSigue: true })
    expect(screen.getByRole('button', { name: 'Seguir también a Ana' })).toHaveTextContent('Seguir también')
  })

  it('cancelar una solicitud no pide confirmación', async () => {
    UserService.dejarDeSeguir.mockResolvedValue({ estado: 'NINGUNO' })
    renderBoton({ solicitado: true, privada: true })

    await userEvent.click(screen.getByRole('button', { name: 'Solicitado a Ana' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Seguir a Ana' })).toBeInTheDocument()
    expect(UserService.dejarDeSeguir).toHaveBeenCalledWith('u2')
  })

  it('dejar de seguir pide confirmación y, si cancelás, no llama a nada', async () => {
    renderBoton({ siguiendo: true })

    await userEvent.click(screen.getByRole('button', { name: 'Siguiendo a Ana' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('Dejar de seguir')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(UserService.dejarDeSeguir).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Siguiendo a Ana' })).toBeInTheDocument()
  })

  it('confirmar dejar de seguir a una cuenta privada advierte que habrá que volver a solicitarlo', async () => {
    UserService.dejarDeSeguir.mockResolvedValue({ estado: 'NINGUNO' })
    const onDelta = vi.fn()
    renderBoton({ siguiendo: true, privada: true }, { onDeltaSeguidores: onDelta })

    await userEvent.click(screen.getByRole('button', { name: 'Siguiendo a Ana' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('Vas a tener que volver a solicitarlo')
    await userEvent.click(screen.getByRole('button', { name: 'Dejar de seguir' }))

    expect(await screen.findByRole('button', { name: 'Seguir a Ana' })).toBeInTheDocument()
    expect(onDelta).toHaveBeenLastCalledWith(-1)
  })

  it('en una cuenta pública la confirmación no menciona volver a solicitar', async () => {
    renderBoton({ siguiendo: true, privada: false })
    await userEvent.click(screen.getByRole('button', { name: 'Siguiendo a Ana' }))
    expect(await screen.findByRole('dialog')).not.toHaveTextContent('volver a solicitarlo')
  })

  it('con una solicitud recibida muestra Aceptar y Eliminar, además del botón de seguir', async () => {
    UserService.aceptar.mockResolvedValue({})
    renderBoton({ solicitudRecibidaId: 's1', privada: false })

    expect(screen.getByRole('button', { name: 'Seguir a Ana' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar solicitud de Ana' }))

    await waitFor(() => expect(UserService.aceptar).toHaveBeenCalledWith('s1'))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Aceptar solicitud de Ana' })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Seguir también a Ana' })).toBeInTheDocument()
  })

  it('Eliminar rechaza la solicitud recibida', async () => {
    UserService.rechazar.mockResolvedValue({})
    renderBoton({ solicitudRecibidaId: 's1' })
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar solicitud de Ana' }))
    await waitFor(() => expect(UserService.rechazar).toHaveBeenCalledWith('s1'))
  })

  it('ante un error vuelve el botón anterior y muestra el mensaje del servidor', async () => {
    UserService.seguir.mockRejectedValue(Object.assign(new Error('Demasiadas solicitudes seguidas'), { status: 429 }))
    renderBoton({ privada: true })

    await userEvent.click(screen.getByRole('button', { name: 'Seguir a Ana' }))

    expect(await screen.findByText('Demasiadas solicitudes seguidas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seguir a Ana' })).toBeInTheDocument()
  })

  it('mientras la petición está en vuelo el botón queda ocupado (aria-busy) y no responde', async () => {
    let resolver
    UserService.seguir.mockReturnValue(new Promise((r) => { resolver = r }))
    renderBoton({})

    await userEvent.click(screen.getByRole('button', { name: 'Seguir a Ana' }))
    const ocupado = screen.getByRole('button', { name: /Actualizando/ })
    expect(ocupado).toHaveAttribute('aria-busy', 'true')
    expect(ocupado).toBeDisabled()

    resolver({ estado: 'SIGUIENDO' })
    expect(await screen.findByRole('button', { name: 'Siguiendo a Ana' })).toBeInTheDocument()
  })

  it('sin relación inicial la consulta al servidor', async () => {
    UserService.relacion.mockResolvedValue({ ...base, siguiendo: true })
    render(
      <ToastProvider>
        <ConfirmarProvider>
          <BotonSeguirUsuario usuarioId="u7" nombre="Beto" />
        </ConfirmarProvider>
      </ToastProvider>
    )
    expect(await screen.findByRole('button', { name: 'Siguiendo a Beto' })).toBeInTheDocument()
    expect(UserService.relacion).toHaveBeenCalledWith('u7')
  })
})
