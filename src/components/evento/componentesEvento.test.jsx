import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('border-beam', () => ({
  BorderBeam: ({ children, active, size }) => <div data-testid="haz-cta" data-active={String(active)} data-size={size}>{children}</div>,
}))
vi.mock('../social/AsistenciaEvento', () => ({ default: () => <button type="button">Asistiré</button> }))

import TextoExpandible from './TextoExpandible'
import DatosClave from './DatosClave'
import BarraAccionEvento from './BarraAccionEvento'
import SelectorEntradas from './SelectorEntradas'
import TarjetaCompra from './TarjetaCompra'

const medidas = { scrollHeight: 0, clientHeight: 0 }
beforeEach(() => {
  medidas.scrollHeight = 0
  medidas.clientHeight = 0
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => medidas.scrollHeight })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => medidas.clientHeight })
})

describe('TextoExpandible', () => {
  it('texto corto: sin botón', () => {
    medidas.scrollHeight = 60
    medidas.clientHeight = 60
    render(<TextoExpandible texto="Corto" />)
    expect(screen.getByText('Corto')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('texto largo: recortado con "Ver más" y al tocarlo "Ver menos" con aria-expanded', async () => {
    medidas.scrollHeight = 240
    medidas.clientHeight = 100
    render(<TextoExpandible texto="Un texto muy largo" />)
    const boton = screen.getByRole('button', { name: 'Ver más' })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Un texto muy largo')).toHaveClass('ui-texto-expandible__texto--recortado')
    expect(boton).toHaveAttribute('aria-controls', screen.getByText('Un texto muy largo').id)
    await userEvent.click(boton)
    const menos = screen.getByRole('button', { name: 'Ver menos' })
    expect(menos).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Un texto muy largo')).not.toHaveClass('ui-texto-expandible__texto--recortado')
    await userEvent.click(menos)
    expect(screen.getByRole('button', { name: 'Ver más' })).toBeInTheDocument()
  })
})

describe('DatosClave', () => {
  it('dibuja las celdas con valor y omite las que faltan', () => {
    const { container } = render(
      <DatosClave celdas={[
        { etiqueta: 'Cuándo', valor: 'sábado, 23 de noviembre', detalle: '23:59 h' },
        { etiqueta: 'Entrada', valor: null },
        { etiqueta: 'Edad', valor: '+18' },
      ]} />
    )
    expect(screen.getByText('sábado, 23 de noviembre')).toBeInTheDocument()
    expect(screen.getByText('23:59 h')).toBeInTheDocument()
    expect(screen.getByText('+18')).toBeInTheDocument()
    expect(screen.queryByText('Entrada')).not.toBeInTheDocument()
    expect(container.querySelectorAll('.ui-datos-clave__celda')).toHaveLength(2)
  })

  it('sin ninguna celda no renderiza nada', () => {
    const { container } = render(<DatosClave celdas={[{ etiqueta: 'Edad', valor: '' }]} />)
    expect(container).toBeEmptyDOMElement()
  })
})

const montarBarra = (props) =>
  render(
    <MemoryRouter>
      <BarraAccionEvento evento={{ id: 'e1' }} onAgregar={props.onAgregar ?? vi.fn()} tema="dark" {...props} />
    </MemoryRouter>
  )

describe('BarraAccionEvento', () => {
  it('es una región "Acciones del evento" con Asistiré y el CTA con el total', () => {
    montarBarra({ totalTexto: '$18.000' })
    const region = screen.getByRole('region', { name: 'Acciones del evento' })
    expect(within(region).getByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
    expect(within(region).getByText('Agregar · $18.000')).toBeInTheDocument()
    expect(within(region).getByRole('button', { name: /Agregar al carrito/ })).toBeEnabled()
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-size', 'pulse-inner')
  })

  it('evento gratuito dice "Agregar · Gratis"', () => {
    montarBarra({ totalTexto: 'Gratis' })
    expect(screen.getByText('Agregar · Gratis')).toBeInTheDocument()
  })

  it('sin entradas: botón deshabilitado con "Sin entradas" y haz inactivo', () => {
    montarBarra({ totalTexto: '$0', sinEntradas: true })
    const boton = screen.getByRole('button', { name: 'Sin entradas' })
    expect(boton).toBeDisabled()
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })

  it('al tocar el CTA llama a onAgregar', async () => {
    const onAgregar = vi.fn()
    montarBarra({ totalTexto: '$1', onAgregar })
    await userEvent.click(screen.getByRole('button', { name: /Agregar al carrito/ }))
    expect(onAgregar).toHaveBeenCalledTimes(1)
  })
})

const OPCIONES = [{ nombre: 'General', precio: 6000 }, { nombre: 'VIP', precio: 9000 }]

describe('SelectorEntradas', () => {
  it('muestra cada tipo con precio y marca el elegido con aria-pressed', async () => {
    const onElegir = vi.fn()
    render(<SelectorEntradas opciones={OPCIONES} gratis={false} elegida="General" onElegir={onElegir} cantidad={1} onCantidad={vi.fn()} />)
    expect(screen.getByRole('button', { name: /General/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /VIP/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: /VIP/ }).textContent).toMatch(/\$9\.000/)
    await userEvent.click(screen.getByRole('button', { name: /VIP/ }))
    expect(onElegir).toHaveBeenCalledWith('VIP')
  })

  it('evento gratis: "Gratis" en vez de precios', () => {
    render(<SelectorEntradas opciones={[{ nombre: 'General', precio: 0 }]} gratis elegida="General" onElegir={vi.fn()} cantidad={1} onCantidad={vi.fn()} />)
    expect(screen.getByText('Gratis')).toBeInTheDocument()
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument()
  })
})

describe('TarjetaCompra', () => {
  const base = { opciones: OPCIONES, gratis: false, elegida: 'VIP', onElegir: vi.fn(), cantidad: 2, onCantidad: vi.fn(), totalTexto: '$18.000', evento: { id: 'e1' }, tema: 'dark', onAgregar: vi.fn() }

  it('contiene entradas, cantidad, total, CTA con haz y Asistiré', () => {
    render(<MemoryRouter><TarjetaCompra {...base} /></MemoryRouter>)
    expect(screen.getByRole('button', { name: /VIP/ })).toBeInTheDocument()
    expect(screen.getByText('$18.000')).toBeInTheDocument()
    const cta = screen.getByRole('button', { name: 'Agregar al carrito' })
    expect(screen.getByTestId('haz-cta')).toContainElement(cta)
    expect(screen.getByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
  })

  it('sin selección posible el CTA está deshabilitado y el haz inactivo', () => {
    render(<MemoryRouter><TarjetaCompra {...base} opciones={[]} elegida={null} sinEntradas /></MemoryRouter>)
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled()
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })
})
