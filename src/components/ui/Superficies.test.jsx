import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FilaAccion from './FilaAccion'
import SeccionCabecera from './SeccionCabecera'
import ChipFecha from './ChipFecha'
import Panel from './Panel'
import Insignia from './Insignia'

const enRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('FilaAccion', () => {
  it('es un único enlace con título y texto, y el chevron es decorativo', () => {
    const { container } = enRouter(<FilaAccion titulo="Armá tu primera salida" texto="Elegí un evento" to="/buscar" />)
    const enlaces = screen.getAllByRole('link')
    expect(enlaces).toHaveLength(1)
    expect(enlaces[0]).toHaveAttribute('href', '/buscar')
    expect(enlaces[0]).toHaveTextContent('Armá tu primera salida')
    expect(enlaces[0]).toHaveTextContent('Elegí un evento')
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('a a, a button')).toHaveLength(0)
  })
  it('etiquetaAccion se usa como nombre accesible del enlace', () => {
    enRouter(<FilaAccion titulo="Ir" to="/x" etiquetaAccion="Ir a buscar eventos" />)
    expect(screen.getByRole('link', { name: 'Ir a buscar eventos' })).toBeInTheDocument()
  })
})

describe('SeccionCabecera', () => {
  it('muestra h2 y "Mostrar todo" solo cuando hay "to"', () => {
    const { rerender } = enRouter(<SeccionCabecera titulo="Destacados" to="/buscar" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Destacados' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /mostrar todo/i })).toHaveAttribute('href', '/buscar')
    rerender(<MemoryRouter><SeccionCabecera titulo="Destacados" /></MemoryRouter>)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('muestra el subtítulo debajo del título y lo asocia al encabezado', () => {
    enRouter(<SeccionCabecera titulo="Recomendados" subtitulo="Planes para esta semana" id="rec" />)
    const sub = screen.getByText('Planes para esta semana')
    expect(sub.tagName).toBe('P')
    expect(sub).toHaveClass('ui-seccion-cabecera__sub')
    expect(screen.getByRole('heading', { level: 2, name: 'Recomendados' })).toHaveAttribute('aria-describedby', sub.id)
  })

  it('sin subtítulo no renderiza párrafo ni aria-describedby', () => {
    const { container } = enRouter(<SeccionCabecera titulo="Destacados" />)
    expect(container.querySelector('.ui-seccion-cabecera__sub')).toBeNull()
    expect(screen.getByRole('heading', { level: 2 })).not.toHaveAttribute('aria-describedby')
  })
})

describe('ChipFecha', () => {
  it('muestra la fecha corta', () => {
    render(<ChipFecha fecha="2026-09-20T22:00:00" hoy={new Date(2026, 8, 14)} />)
    expect(screen.getByText('Dom 20/09')).toBeInTheDocument()
  })
  it('no renderiza nada sin fecha válida', () => {
    const { container } = render(<ChipFecha fecha="" />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('Panel e Insignia', () => {
  it('Panel renderiza hijos con la clase y permite cambiar la etiqueta', () => {
    render(<Panel as="section" aria-label="Resumen">contenido</Panel>)
    expect(screen.getByRole('region', { name: 'Resumen' })).toHaveClass('ui-panel')
  })
  it('Insignia aplica la variante verificado', () => {
    render(<Insignia variante="verificado">Lugar verificado</Insignia>)
    expect(screen.getByText('Lugar verificado')).toHaveClass('ui-insignia', 'ui-insignia--verificado')
  })
})
