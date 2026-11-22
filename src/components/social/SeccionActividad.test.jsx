import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/asistenciaService', () => ({ AsistenciaService: { actividad: vi.fn() } }))

import { AsistenciaService } from '../../services/asistenciaService'
import SeccionActividad from './SeccionActividad'

const item = (id, titulo, oculta = false) => ({
  publicacion: { id, titulo, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '/img/Generos/TECHNO.jpg', lugarNombre: 'Club' },
  oculta,
})
const pagina = (items) => ({ contenido: items, pagina: 0, tamanio: 12, totalElementos: items.length, totalPaginas: 1 })

function renderSeccion(props) {
  return render(
    <MemoryRouter>
      <SeccionActividad usuarioId="u1" nombre="Ana" {...props} />
    </MemoryRouter>
  )
}

beforeEach(() => {
  AsistenciaService.actividad.mockReset()
})

describe('SeccionActividad', () => {
  it('pide próximas y pasadas y las muestra en secciones separadas', async () => {
    AsistenciaService.actividad.mockImplementation((id, { tipo }) =>
      Promise.resolve(tipo === 'pasadas' ? pagina([item('p1', 'Noche Retro')]) : pagina([item('e1', 'Techno Fest')]))
    )
    renderSeccion({ propia: true })

    expect(await screen.findByRole('heading', { name: 'Próximas salidas' })).toBeInTheDocument()
    expect(await screen.findByText('Techno Fest')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Fui' })).toBeInTheDocument()
    expect(await screen.findByText('Noche Retro')).toBeInTheDocument()
    expect(AsistenciaService.actividad).toHaveBeenCalledWith('u1', expect.objectContaining({ tipo: 'proximas' }))
    expect(AsistenciaService.actividad).toHaveBeenCalledWith('u1', expect.objectContaining({ tipo: 'pasadas' }))
  })

  it('en el perfil propio marca con un candado las salidas ocultas', async () => {
    AsistenciaService.actividad.mockImplementation((id, { tipo }) =>
      Promise.resolve(tipo === 'pasadas' ? pagina([]) : pagina([item('e1', 'Secreto', true), item('e2', 'Público')]))
    )
    renderSeccion({ propia: true })
    await screen.findByText('Secreto')
    expect(screen.getAllByRole('img', { name: 'Oculta para los demás' })).toHaveLength(1)
  })

  it('el perfil ajeno nunca muestra la insignia de oculta', async () => {
    AsistenciaService.actividad.mockResolvedValue(pagina([item('e1', 'Público')]))
    renderSeccion({ propia: false })
    await screen.findAllByText('Público')
    expect(screen.queryByRole('img', { name: 'Oculta para los demás' })).toBeNull()
  })

  it('estados vacíos con copy simple, propio y ajeno', async () => {
    AsistenciaService.actividad.mockResolvedValue(pagina([]))
    const { unmount } = renderSeccion({ propia: true })
    expect(await screen.findByText('Cuando marques que vas a un evento, aparece acá.')).toBeInTheDocument()
    expect(screen.getByText('Los eventos a los que vayas quedan registrados acá.')).toBeInTheDocument()
    unmount()
    renderSeccion({ propia: false })
    expect(await screen.findByText('Ana todavía no marcó salidas próximas.')).toBeInTheDocument()
  })

  it('un 403 muestra que no comparte su actividad y no pide la segunda lista como error', async () => {
    AsistenciaService.actividad.mockRejectedValue(Object.assign(new Error('x'), { status: 403 }))
    renderSeccion({ propia: false })
    expect(await screen.findByText('Ana no comparte su actividad.')).toBeInTheDocument()
  })

  it('un error de red ofrece reintentar', async () => {
    AsistenciaService.actividad.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    AsistenciaService.actividad.mockResolvedValue(pagina([]))
    renderSeccion({ propia: true })
    const boton = await screen.findAllByRole('button', { name: 'Reintentar' })
    await userEvent.click(boton[0])
    await waitFor(() => expect(AsistenciaService.actividad.mock.calls.length).toBeGreaterThan(2))
  })

  it('el evento enlaza a su detalle', async () => {
    AsistenciaService.actividad.mockResolvedValue(pagina([item('e1', 'Techno Fest')]))
    renderSeccion({ propia: true })
    const enlaces = await screen.findAllByRole('link', { name: /Techno Fest/ })
    expect(enlaces[0]).toHaveAttribute('href', '/evento/e1')
  })
})
