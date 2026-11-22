import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/UserService', () => ({ UserService: { relacion: vi.fn() } }))
vi.mock('../../services/chatService', () => ({ chatService: { iniciar: vi.fn() } }))

import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import SeguirUsuario from './SeguirUsuario'

const base = { siguiendo: false, solicitado: false, teSigue: false, mutuo: false, privada: false, solicitudRecibidaId: null }

const renderar = (relacion, props = {}) =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <SeguirUsuario usuarioId="u2" nombre="Ana" relacionInicial={{ ...base, ...relacion }} {...props} />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )

describe('SeguirUsuario con botón Mensaje', () => {
  it('con conMensaje y amistad mutua aparece "Mensaje"', () => {
    renderar({ siguiendo: true, teSigue: true, mutuo: true }, { conMensaje: true })
    expect(screen.getByRole('button', { name: 'Enviar mensaje a Ana' })).toBeInTheDocument()
  })

  it('sin amistad mutua no aparece', () => {
    renderar({ siguiendo: true, teSigue: false, mutuo: false }, { conMensaje: true })
    expect(screen.queryByRole('button', { name: /Enviar mensaje/ })).not.toBeInTheDocument()
  })

  it('sin la opción conMensaje no aparece ni siendo amigos', () => {
    renderar({ siguiendo: true, teSigue: true, mutuo: true })
    expect(screen.queryByRole('button', { name: /Enviar mensaje/ })).not.toBeInTheDocument()
  })
})
