import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../services/asistenciaService', () => ({ AsistenciaService: { favoritos: vi.fn() } }))

import { AsistenciaService } from '../services/asistenciaService'
import Favoritos from './Favoritos'

const evento = (id, titulo) => ({ id, titulo, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', lugarNombre: 'Club', likes: 4 })
const pagina = (items, totalPaginas = 1) => ({ contenido: items, pagina: 0, tamanio: 12, totalElementos: items.length, totalPaginas })

function renderPagina() {
  return render(
    <MemoryRouter>
      <Favoritos />
    </MemoryRouter>
  )
}

beforeEach(() => {
  AsistenciaService.favoritos.mockReset()
})

describe('Favoritos', () => {
  it('lista los eventos con me gusta con un único h1', async () => {
    AsistenciaService.favoritos.mockResolvedValue(pagina([evento('e1', 'Techno Fest'), evento('e2', 'Rock Night')]))
    renderPagina()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(await screen.findByRole('link', { name: /Techno Fest/ })).toHaveAttribute('href', '/evento/e1')
    expect(screen.getByRole('link', { name: /Rock Night/ })).toBeInTheDocument()
    expect(screen.queryByText('Próximamente')).toBeNull()
  })

  it('sin favoritos: estado vacío simple con "Explorar eventos"', async () => {
    AsistenciaService.favoritos.mockResolvedValue(pagina([], 0))
    renderPagina()
    expect(await screen.findByText('Acá van a estar los eventos que marques como favoritos.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explorar eventos' })).toHaveAttribute('href', '/buscar')
  })

  it('un error ofrece reintentar y vuelve a cargar', async () => {
    AsistenciaService.favoritos.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    AsistenciaService.favoritos.mockResolvedValue(pagina([evento('e1', 'Techno Fest')]))
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('link', { name: /Techno Fest/ })).toBeInTheDocument()
  })

  it('con más páginas ofrece "Ver más" y suma los eventos', async () => {
    AsistenciaService.favoritos.mockResolvedValueOnce(pagina([evento('e1', 'Uno')], 2))
    AsistenciaService.favoritos.mockResolvedValueOnce(pagina([evento('e2', 'Dos')], 2))
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Ver más' }))
    expect(await screen.findByRole('link', { name: /Dos/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Uno/ })).toBeInTheDocument()
  })
})
