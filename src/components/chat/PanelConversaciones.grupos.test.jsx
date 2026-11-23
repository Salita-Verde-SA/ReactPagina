import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}`, ApiError: class ApiError extends Error {} }))
vi.mock('../../services/chatService', () => ({
  chatService: { candidatos: vi.fn(), iniciar: vi.fn(), crearGrupo: vi.fn(), subirFotoGrupo: vi.fn() },
}))

import { chatService } from '../../services/chatService'
import PanelConversaciones from './PanelConversaciones'

const grupo = {
  id: 'g1',
  tipo: 'GRUPO',
  usuario: null,
  ultimoMensaje: null,
  actualizada: '2026-11-22T12:00:00Z',
  noLeidos: 0,
  soloLectura: false,
  grupo: { nombre: 'Previa sábado', tieneFoto: false, cantidadMiembros: 3, avatares: [], soyAdmin: true },
}
const directa = {
  id: 'c1',
  usuario: { id: 'u2', username: 'bea', nombre: 'Bea', apellido: 'Paz', fotoPerfil: '', estadoActividad: null },
  ultimoMensaje: { autorId: 'u2', texto: 'hola', creado: '2026-11-22T12:00:00Z' },
  actualizada: '2026-11-22T12:00:00Z',
  noLeidos: 0,
  soloLectura: false,
}

const montar = (conversaciones = [grupo, directa]) =>
  render(
    <MemoryRouter>
      <PanelConversaciones conversaciones={conversaciones} cargando={false} error={null} reintentar={vi.fn()} usuarioId="yo" />
    </MemoryRouter>
  )

beforeEach(() => {
  chatService.candidatos.mockReset().mockResolvedValue({ contenido: [] })
})

describe('PanelConversaciones: grupos', () => {
  it('ofrece "Nuevo grupo" y abre la hoja de dos pasos', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Nuevo grupo' }))
    expect(await screen.findByRole('dialog', { name: 'Nuevo grupo' })).toBeInTheDocument()
    await waitFor(() => expect(chatService.candidatos).toHaveBeenCalled())
  })

  it('Escape cierra la hoja', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Nuevo grupo' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('el buscador filtra grupos por nombre sin romperse con usuario nulo', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Buscar en mensajes' }))
    await user.type(screen.getByRole('searchbox', { name: 'Buscar en mensajes' }), 'previa')
    expect(screen.getByRole('link', { name: /Previa sábado/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Bea Paz/ })).toBeNull()
  })

  it('con la lista vacía también se puede crear un grupo', () => {
    montar([])
    expect(screen.getByRole('button', { name: 'Nuevo grupo' })).toBeInTheDocument()
  })
})
