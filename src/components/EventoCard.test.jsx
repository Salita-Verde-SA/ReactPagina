import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))

import EventoCard from './EventoCard'

const evento = {
  id: 'e1',
  titulo: 'Noche Techno',
  fechaEvento: '2026-12-05T22:00:00',
  horaEvento: '22:00',
  imagenPortada: '/img/Generos/TECHNO.jpg',
  lugarNombre: 'Nikki Club',
  likes: 42,
}

function renderCard(props) {
  return render(
    <MemoryRouter>
      <EventoCard evento={{ ...evento, ...props }} variante={props?.variante} amigos={props?.amigos} />
    </MemoryRouter>
  )
}

describe('EventoCard (variante bloque, por defecto)', () => {
  it('enlaza a /evento/:id y muestra título, lugar, chip de fecha y likes', () => {
    const { container } = renderCard()
    const enlace = screen.getByRole('link')
    expect(enlace).toHaveAttribute('href', '/evento/e1')
    expect(enlace).toHaveClass('ui-evento', 'ui-evento--bloque')
    expect(screen.getByText('Noche Techno')).toBeInTheDocument()
    expect(screen.getByText('Nikki Club')).toBeInTheDocument()
    expect(screen.getByText('Sáb 05/12')).toHaveClass('ui-chip-fecha')
    expect(container.querySelector('.ui-evento__likes').textContent).toContain('42')
  })

  it('usa la portada estática o la de la API según el valor', () => {
    const { container, unmount } = renderCard()
    expect(container.querySelector('img')).toHaveAttribute('src', '/img/Generos/TECHNO.jpg')
    unmount()
    const otra = renderCard({ imagenPortada: 'portadas/x.png' })
    expect(otra.container.querySelector('img')).toHaveAttribute('src', '/api/publicaciones/e1/portada')
  })

  it('usa el placeholder sin portada y omite likes si no vienen', () => {
    const { container } = renderCard({ imagenPortada: '', likes: undefined })
    expect(container.querySelector('img').getAttribute('src')).toMatch(/^\/img\//)
    expect(container.querySelector('.ui-evento__likes')).toBeNull()
  })

  it('omite el lugar si no viene y no renderiza avatares sin amigos', () => {
    const { container } = renderCard({ lugarNombre: undefined, likes: undefined })
    expect(container.querySelector('.ui-evento__meta')).toBeNull()
    expect(container.querySelector('.Amigos-que-asistiran')).toBeNull()
  })
})

describe('EventoCard (variante horizontal)', () => {
  it('mantiene enlace, título y lugar y muestra la fecha corta junto al lugar', () => {
    const { container } = renderCard({ variante: 'horizontal' })
    const enlace = screen.getByRole('link')
    expect(enlace).toHaveAttribute('href', '/evento/e1')
    expect(enlace).toHaveClass('ui-evento--horizontal')
    expect(screen.getByText('Noche Techno')).toBeInTheDocument()
    expect(container.querySelector('.ui-evento__meta').textContent).toBe('Sáb 05/12 · Nikki Club')
  })

  it('muestra avatares de amigos cuando se pasan', () => {
    const amigos = [{ id: 'a1', username: 'ana', nombre: 'Ana', apellido: 'Paz', fotoPerfil: '' }]
    const { container } = renderCard({ variante: 'horizontal', amigos })
    expect(container.querySelector('.Amigos-que-asistiran .ui-avatar')).toHaveAttribute('aria-label', 'Ana Paz')
    expect(screen.getByRole('group', { name: 'Ana Paz va' })).toBeInTheDocument()
  })
})
