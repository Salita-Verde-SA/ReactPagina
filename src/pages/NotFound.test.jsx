import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NotFound from './NotFound'
import Prohibido from './Prohibido'
import { TEXTOS } from '../utils/textos'

const conRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('NotFound (404)', () => {
  it('muestra un único h1 "Error 404" y el texto con humor', () => {
    conRouter(<NotFound />)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(TEXTOS.error404.titulo)
    expect(screen.getByText(TEXTOS.error404.texto)).toBeInTheDocument()
  })

  it('ofrece "Volver al inicio" (primario, a /) y "Buscar eventos" (a /buscar)', () => {
    conRouter(<NotFound />)
    const inicio = screen.getByRole('link', { name: 'Volver al inicio' })
    expect(inicio).toHaveAttribute('href', '/')
    expect(inicio).toHaveClass('ui-boton--primario')
    expect(screen.getByRole('link', { name: 'Buscar eventos' })).toHaveAttribute('href', '/buscar')
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('el elemento visual es decorativo y no usa fuentes CDN', () => {
    const { container } = conRouter(<NotFound />)
    expect(container.querySelector('.pagina-error__marca')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('i')).toBeNull()
  })
})

describe('Prohibido (403)', () => {
  it('muestra "Error 403", el texto VIP y un enlace al inicio', () => {
    conRouter(<Prohibido />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(TEXTOS.error403.titulo)
    expect(screen.getByText('Esta zona es VIP y no estás en la lista.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  })
})
