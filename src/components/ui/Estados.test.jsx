import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Spinner from './Spinner'
import Esqueleto from './Esqueleto'
import EstadoVacio from './EstadoVacio'

describe('Spinner', () => {
  it('es un role="status" con la etiqueta como nombre', () => {
    render(<Spinner etiqueta="Guardando…" />)
    expect(screen.getByRole('status', { name: 'Guardando…' })).toBeInTheDocument()
  })
  it('por defecto dice "Cargando…"', () => {
    render(<Spinner />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
  })
  it('decorativo no anuncia nada', () => {
    const { container } = render(<Spinner decorativo />)
    expect(screen.queryByRole('status')).toBeNull()
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
  it('con mostrarEtiqueta el texto se ve junto al anillo', () => {
    render(<Spinner etiqueta="Cargando amigos…" mostrarEtiqueta />)
    expect(screen.getByText('Cargando amigos…')).not.toHaveClass('solo-lectores')
  })
  it('aplica el tamaño', () => {
    const { container } = render(<Spinner tamanio="sm" />)
    expect(container.firstChild).toHaveClass('ui-spinner--sm')
  })
})

describe('Esqueleto', () => {
  it('renderiza la cantidad de líneas pedida, ocultas a la accesibilidad', () => {
    const { container } = render(<Esqueleto variante="fila" lineas={3} />)
    const bloques = container.querySelectorAll('.ui-esqueleto__bloque')
    expect(bloques).toHaveLength(3)
    bloques.forEach((b) => expect(b).toHaveAttribute('aria-hidden', 'true'))
  })
  it('hay un único role="status" con nombre accesible', () => {
    render(<Esqueleto lineas={4} etiqueta="Cargando amigos…" />)
    expect(screen.getAllByRole('status')).toHaveLength(1)
    expect(screen.getByRole('status', { name: 'Cargando amigos…' })).toBeInTheDocument()
  })
  it('por defecto es una línea de texto', () => {
    const { container } = render(<Esqueleto />)
    expect(container.querySelectorAll('.ui-esqueleto__bloque')).toHaveLength(1)
    expect(container.querySelector('.ui-esqueleto__bloque')).toHaveClass('ui-esqueleto__bloque--texto')
  })
})

describe('EstadoVacio', () => {
  const renderVacio = (props) =>
    render(
      <MemoryRouter>
        <EstadoVacio {...props} />
      </MemoryRouter>
    )

  it('muestra ícono decorativo, texto y exactamente un enlace', () => {
    const { container } = renderVacio({
      icono: 'carrito-vacio',
      texto: 'Tu carrito está vacío',
      accion: { texto: 'Buscar eventos', to: '/buscar' },
    })
    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument()
    const enlaces = screen.getAllByRole('link')
    expect(enlaces).toHaveLength(1)
    expect(enlaces[0]).toHaveAttribute('href', '/buscar')
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
  it('la acción puede ser un botón con onClick', () => {
    let clics = 0
    renderVacio({ icono: 'mas', texto: 'Nada', accion: { texto: 'Reintentar', onClick: () => { clics += 1 } } })
    screen.getByRole('button', { name: 'Reintentar' }).click()
    expect(clics).toBe(1)
  })
  it('sin acción no renderiza enlaces ni botones', () => {
    renderVacio({ icono: 'mas', texto: 'Nada por acá' })
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('muestra el detalle opcional', () => {
    renderVacio({ icono: 'mas', texto: 'Título', detalle: 'Más contexto' })
    expect(screen.getByText('Más contexto')).toBeInTheDocument()
  })
})
