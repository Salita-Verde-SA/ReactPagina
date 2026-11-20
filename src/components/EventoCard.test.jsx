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
  likes: 42,
}

function renderCard(props) {
  return render(
    <MemoryRouter>
      <EventoCard evento={{ ...evento, ...props }} />
    </MemoryRouter>
  )
}

describe('EventoCard', () => {
  it('enlaza a /evento/:id y muestra título, fecha formateada y likes', () => {
    const { container } = renderCard()
    const enlace = screen.getByRole('link')
    expect(enlace).toHaveAttribute('href', '/evento/e1')
    expect(enlace).toHaveClass('tarjeta-recomendado')
    expect(screen.getByText(/Noche Techno/)).toBeInTheDocument()
    expect(container.querySelector('.informacion').textContent).toMatch(/5 de diciembre/)
    expect(container.querySelector('.Contador-de-likes').textContent).toContain('42')
  })

  it('usa la portada estática o la de la API según el valor', () => {
    const { container, unmount } = renderCard()
    expect(container.querySelector('img.foto-event')).toHaveAttribute('src', '/img/Generos/TECHNO.jpg')
    unmount()
    const otra = renderCard({ imagenPortada: 'portadas/x.png' })
    expect(otra.container.querySelector('img.foto-event')).toHaveAttribute('src', '/api/publicaciones/e1/portada')
  })

  it('usa el placeholder sin portada y omite likes si no vienen', () => {
    const { container } = renderCard({ imagenPortada: '', likes: undefined })
    expect(container.querySelector('img.foto-event').getAttribute('src')).toMatch(/^\/img\//)
    expect(container.querySelector('.Contador-de-likes')).toBeNull()
  })

  it('no renderiza avatares si no se pasan amigos', () => {
    const { container } = renderCard()
    expect(container.querySelector('.Amigos-que-asistiran')).toBeNull()
  })
})
