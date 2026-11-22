import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/asistenciaService', () => ({ AsistenciaService: { amigosVan: vi.fn() } }))

import { AsistenciaService } from '../../services/asistenciaService'
import AmigosVan from './AmigosVan'

const persona = (n, extra = {}) => ({
  id: `u${n}`, username: `user${n}`, nombre: `Nombre${n}`, apellido: 'Apellido', fotoPerfil: '', privada: false, ...extra,
})
const pagina = (items, total = items.length) => ({ contenido: items, pagina: 0, tamanio: 20, totalElementos: total, totalPaginas: 1 })

function renderAmigos() {
  return render(
    <MemoryRouter>
      <AmigosVan eventoId="e1" />
    </MemoryRouter>
  )
}

beforeEach(() => {
  AsistenciaService.amigosVan.mockReset()
})

describe('AmigosVan', () => {
  it('sin amigos que vayan no muestra nada', async () => {
    AsistenciaService.amigosVan.mockResolvedValue(pagina([]))
    const { container } = renderAmigos()
    await waitFor(() => expect(AsistenciaService.amigosVan).toHaveBeenCalled())
    expect(container.querySelector('.ui-amigos-van')).toBeNull()
  })

  it('muestra la pila de avatares y "N amigos van" con el total del servidor', async () => {
    AsistenciaService.amigosVan.mockResolvedValue(pagina([persona(1), persona(2), persona(3)], 6))
    const { container } = renderAmigos()
    const boton = await screen.findByRole('button', { name: /6 amigos van/ })
    expect(boton).toBeInTheDocument()
    expect(container.querySelectorAll('.Amigos-que-asistiran .ui-avatar')).toHaveLength(3)
    expect(screen.getByText('+3')).toBeInTheDocument()
  })

  it('con un solo amigo usa el singular', async () => {
    AsistenciaService.amigosVan.mockResolvedValue(pagina([persona(1)]))
    renderAmigos()
    expect(await screen.findByRole('button', { name: /1 amigo va/ })).toBeInTheDocument()
  })

  it('abre una lista con todos los amigos como enlaces a su perfil y se cierra con Escape', async () => {
    AsistenciaService.amigosVan.mockResolvedValue(pagina([persona(1), persona(2)]))
    renderAmigos()
    await userEvent.click(await screen.findByRole('button', { name: /2 amigos van/ }))

    const dialogo = await screen.findByRole('dialog', { name: 'Amigos que van' })
    expect(dialogo).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Nombre1 Apellido/ })).toHaveAttribute('href', '/perfil/user1')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('si la consulta falla no rompe la página ni muestra nada', async () => {
    AsistenciaService.amigosVan.mockRejectedValue(new Error('x'))
    const { container } = renderAmigos()
    await waitFor(() => expect(AsistenciaService.amigosVan).toHaveBeenCalled())
    expect(container.querySelector('.ui-amigos-van')).toBeNull()
  })
})
