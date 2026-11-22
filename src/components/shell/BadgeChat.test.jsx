import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/chatService', () => ({ chatService: { noLeidos: vi.fn() } }))
vi.mock('../../services/notificacionesService', () => ({ notificacionesService: { noLeidas: vi.fn().mockResolvedValue(0) } }))

import { chatService } from '../../services/chatService'
import BarraInferior from './BarraInferior'
import HeaderAcciones from './HeaderAcciones'

beforeEach(() => {
  chatService.noLeidos.mockReset().mockResolvedValue(0)
})

const barra = (ruta = '/') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <BarraInferior foto="" cantidadCarrito={0} menuAbierto={false} onAlternarMenu={() => {}} botonUsuarioRef={{ current: null }} onCerrar={() => {}} />
    </MemoryRouter>
  )

const header = (props = {}) =>
  render(
    <MemoryRouter>
      <HeaderAcciones
        movil={false}
        usuario={{ id: 'u1', roles: ['USER'] }}
        foto=""
        cantidadCarrito={0}
        menuAbierto={false}
        botonUsuarioRef={{ current: null }}
        menuUsuarioRef={{ current: null }}
        onCerrar={() => {}}
        {...props}
      />
    </MemoryRouter>
  )

describe('Badge de mensajes no leídos', () => {
  it('barra inferior: con 3 muestra "3" y lo dice en el nombre accesible', async () => {
    chatService.noLeidos.mockResolvedValue(3)
    barra()
    const enlace = await screen.findByRole('link', { name: 'Mensajes, 3 mensajes sin leer' })
    expect(enlace.querySelector('.ui-contador')).toHaveTextContent('3')
  })

  it('barra inferior: con 0 no hay insignia y el nombre es "Mensajes"', async () => {
    barra()
    const enlace = await screen.findByRole('link', { name: 'Mensajes' })
    await waitFor(() => expect(chatService.noLeidos).toHaveBeenCalled())
    expect(enlace.querySelector('.ui-contador')).toBeNull()
  })

  it('barra inferior: más de 9 se muestra 9+', async () => {
    chatService.noLeidos.mockResolvedValue(14)
    barra()
    const enlace = await screen.findByRole('link', { name: 'Mensajes, 14 mensajes sin leer' })
    expect(enlace.querySelector('.ui-contador')).toHaveTextContent('9+')
  })

  it('barra inferior: dentro de un hilo no se muestra', () => {
    barra('/mensajes/c1')
    expect(screen.queryByRole('navigation', { name: 'Barra inferior' })).not.toBeInTheDocument()
  })

  it('barra inferior: en la lista de mensajes sí se muestra', () => {
    barra('/mensajes')
    expect(screen.getByRole('navigation', { name: 'Barra inferior' })).toBeInTheDocument()
  })

  it('header de escritorio: ícono de chat con la insignia', async () => {
    chatService.noLeidos.mockResolvedValue(2)
    header()
    const enlace = await screen.findByRole('link', { name: 'Mensajes, 2 mensajes sin leer' })
    expect(enlace.querySelector('.ui-contador')).toHaveTextContent('2')
  })

  it('header sin sesión o en móvil no consulta los no leídos del chat', () => {
    header({ usuario: null })
    header({ movil: true })
    expect(chatService.noLeidos).not.toHaveBeenCalled()
  })
})
