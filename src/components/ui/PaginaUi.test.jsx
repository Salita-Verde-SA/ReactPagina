import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import CabeceraPagina from './CabeceraPagina'
import Pasos from './Pasos'
import { estadoPaso } from '../../utils/pasos'

const conRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('CabeceraPagina', () => {
  it('sin volverA tiene h1 y ningún enlace Volver', () => {
    conRouter(<CabeceraPagina titulo="Perfil" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Perfil' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /volver/i })).toBeNull()
  })
  it('con volverA muestra el enlace con su texto y destino', () => {
    conRouter(<CabeceraPagina titulo="Idioma" volverA="/configuracion" volverTexto="Volver a configuración" />)
    expect(screen.getByRole('link', { name: /Volver a configuración/ })).toHaveAttribute('href', '/configuracion')
  })
  it('el texto de vuelta por defecto es "Volver"', () => {
    conRouter(<CabeceraPagina titulo="X" volverA="/" />)
    expect(screen.getByRole('link', { name: /^Volver$/ })).toBeInTheDocument()
  })
  it('muestra subtítulo y acciones cuando se dan', () => {
    conRouter(<CabeceraPagina titulo="Panel" subtitulo="Tus eventos" acciones={<button>Crear evento</button>} />)
    expect(screen.getByText('Tus eventos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Crear evento' })).toBeInTheDocument()
  })
  it('el ícono de volver es decorativo', () => {
    const { container } = conRouter(<CabeceraPagina titulo="X" volverA="/" />)
    expect(container.querySelector('a svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('estadoPaso()', () => {
  it('clasifica según el paso actual', () => {
    expect(estadoPaso(0, 2)).toBe('completado')
    expect(estadoPaso(1, 2)).toBe('completado')
    expect(estadoPaso(2, 2)).toBe('actual')
    expect(estadoPaso(3, 2)).toBe('pendiente')
  })
  it('con el primer paso actual nada está completado', () => {
    expect(estadoPaso(0, 0)).toBe('actual')
    expect(estadoPaso(1, 0)).toBe('pendiente')
  })
})

describe('Pasos', () => {
  const PASOS = ['Orden', 'Envío', 'Confirmación', 'Pago']

  it('es una lista ordenada con un ítem por paso', () => {
    render(<Pasos pasos={PASOS} actual={0} />)
    expect(screen.getByRole('list')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
  })
  it('el actual tiene aria-current="step"; los anteriores dicen completado', () => {
    render(<Pasos pasos={PASOS} actual={2} />)
    const items = screen.getAllByRole('listitem')
    expect(items[2]).toHaveAttribute('aria-current', 'step')
    expect(items[0]).not.toHaveAttribute('aria-current')
    expect(items[0]).toHaveTextContent(/completado/i)
    expect(items[1]).toHaveTextContent(/completado/i)
    expect(items[3]).not.toHaveTextContent(/completado/i)
    expect(items[3]).toHaveClass('ui-pasos__item--pendiente')
  })
  it('al avanzar de Orden a Envío cambia el paso actual', () => {
    const { rerender } = render(<Pasos pasos={PASOS} actual={0} />)
    expect(screen.getByText('Orden').closest('li')).toHaveAttribute('aria-current', 'step')
    rerender(<Pasos pasos={PASOS} actual={1} />)
    expect(screen.getByText('Envío').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Orden').closest('li')).toHaveTextContent(/completado/i)
  })
})
