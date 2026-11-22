import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))

import EventoCard from './EventoCard'

const evento = { id: 'e1', titulo: 'Noche Techno', fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', lugarNombre: 'Nikki Club', likes: 4 }

const renderCard = (props) =>
  render(
    <MemoryRouter>
      <EventoCard evento={evento} variante="horizontal" {...props} />
    </MemoryRouter>
  )

describe('EventoCard: motivos de la recomendación', () => {
  it('muestra los motivos como chips pequeños', () => {
    renderCard({ motivos: [{ codigo: 'AMIGOS', texto: '2 amigos van' }, { codigo: 'GENERO', texto: 'Te gusta el techno' }] })
    const lista = screen.getByRole('list', { name: 'Por qué te lo recomendamos' })
    expect(lista).toHaveTextContent('2 amigos van')
    expect(lista).toHaveTextContent('Te gusta el techno')
  })

  it('muestra como máximo dos motivos', () => {
    renderCard({ motivos: [{ texto: 'uno' }, { texto: 'dos' }, { texto: 'tres' }] })
    expect(screen.queryByText('tres')).not.toBeInTheDocument()
    expect(screen.getByText('dos')).toBeInTheDocument()
  })

  it('sin motivos no hay lista', () => {
    renderCard({})
    expect(screen.queryByRole('list', { name: 'Por qué te lo recomendamos' })).not.toBeInTheDocument()
    renderCard({ motivos: [] })
    expect(screen.queryByRole('list', { name: 'Por qué te lo recomendamos' })).not.toBeInTheDocument()
  })
})
