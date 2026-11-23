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

const CTA = { resumen: '2 entradas', valor: '$18.000', accion: 'Agregar', nombre: 'Agregar 2 entradas al carrito por $18.000' }

const montarBarra = (props = {}) =>
  render(
    <MemoryRouter>
      <BarraAccionEvento evento={{ id: 'e1' }} cta={CTA} tema="dark" {...props} />
    </MemoryRouter>
  )

describe('BarraAccionEvento', () => {
  it('es una región "Acciones del evento" con Asistiré y el CTA talón con el total', () => {
    montarBarra()
    const region = screen.getByRole('region', { name: 'Acciones del evento' })
    expect(within(region).getByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
    const cta = within(region).getByRole('button', { name: 'Agregar 2 entradas al carrito por $18.000' })
    expect(cta).toBeEnabled()
    expect(within(region).getByText('2 entradas')).toBeInTheDocument()
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-size', 'pulse-inner')
    expect(screen.getByTestId('haz-cta')).toContainElement(cta)
  })

  it('evento gratuito: el CTA muestra "Gratis"', () => {
    montarBarra({ cta: { ...CTA, resumen: '1 entrada', valor: 'Gratis', nombre: 'Agregar 1 entrada al carrito, gratis' } })
    expect(screen.getByRole('button', { name: 'Agregar 1 entrada al carrito, gratis' })).toBeEnabled()
    expect(screen.getAllByText('Gratis').length).toBeGreaterThan(0)
  })

  it('sin selección o sin entradas el CTA está deshabilitado y el haz inactivo', () => {
    montarBarra({ cta: { resumen: 'Todavía no hay entradas', valor: '—', accion: 'Sin entradas', nombre: 'Sin entradas', deshabilitado: true } })
    expect(screen.getByRole('button', { name: 'Sin entradas' })).toBeDisabled()
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })

  it('al tocar el CTA llama a su onClick', async () => {
    const onClick = vi.fn()
    montarBarra({ cta: { ...CTA, onClick } })
    await userEvent.click(screen.getByRole('button', { name: /Agregar 2 entradas/ }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('en la barra el único primario es el CTA: no hay "Agregar al carrito" aparte', () => {
    montarBarra()
    expect(screen.getAllByRole('button')).toHaveLength(2) // Asistiré y el CTA
  })
})

const OPCIONES = [{ nombre: 'General', precio: 6000 }, { nombre: 'VIP', precio: 9000 }]

describe('TarjetaCompra', () => {
  const base = { opciones: OPCIONES, gratis: false, cantidades: { VIP: 2 }, onCambiar: vi.fn(), cta: CTA, evento: { id: 'e1' }, tema: 'dark' }

  it('contiene el título "Entradas", los talones, el CTA talón con haz y Asistiré', () => {
    render(<MemoryRouter><TarjetaCompra {...base} /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Entradas' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'VIP' })).toHaveAttribute('data-elegido')
    expect(screen.getByRole('group', { name: 'General' })).not.toHaveAttribute('data-elegido')
    const cta = screen.getByRole('button', { name: CTA.nombre })
    expect(screen.getByTestId('haz-cta')).toContainElement(cta)
    expect(screen.getByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
  })

  it('los talones de la tarjeta piden cambios de cantidad', async () => {
    const onCambiar = vi.fn()
    render(<MemoryRouter><TarjetaCompra {...base} onCambiar={onCambiar} /></MemoryRouter>)
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una General' }))
    expect(onCambiar).toHaveBeenCalledWith('General', 1)
  })

  it('sin tipos el CTA está deshabilitado y el haz inactivo', () => {
    const cta = { resumen: 'Todavía no hay entradas', valor: '—', accion: 'Sin entradas', nombre: 'Sin entradas', deshabilitado: true }
    render(<MemoryRouter><TarjetaCompra {...base} opciones={[]} cantidades={{}} cta={cta} /></MemoryRouter>)
    expect(screen.getByRole('button', { name: 'Sin entradas' })).toBeDisabled()
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })
})
