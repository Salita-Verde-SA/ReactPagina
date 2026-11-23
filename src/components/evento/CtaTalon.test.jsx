import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { estadoCta } from '../../utils/entradas'

vi.mock('border-beam', () => ({
  BorderBeam: ({ children, active, size }) => <div data-testid="haz-cta" data-active={String(active)} data-size={size}>{children}</div>,
}))

import CtaTalon from './CtaTalon'
import BotonComprar from './BotonComprar'

describe('estadoCta (función pura)', () => {
  it('sin selección: invita a elegir (activo, estado vacío)', () => {
    expect(estadoCta({ cantidad: 0, total: 0, gratis: false, sinEntradas: false })).toMatchObject({
      resumen: 'Elegí tus entradas', valor: '$0', accion: 'Agregar', deshabilitado: false, vacio: true, nombre: 'Elegí tus entradas',
    })
  })

  it('con selección: cantidad, total y nombre accesible con la acción completa', () => {
    expect(estadoCta({ cantidad: 3, total: 36500, gratis: false })).toMatchObject({
      resumen: '3 entradas', valor: '$36.500', accion: 'Agregar', deshabilitado: false,
      nombre: 'Agregar 3 entradas al carrito por $36.500',
    })
    expect(estadoCta({ cantidad: 1, total: 6000, gratis: false })).toMatchObject({
      resumen: '1 entrada', nombre: 'Agregar 1 entrada al carrito por $6.000',
    })
  })

  it('evento gratis: el total dice "Gratis"', () => {
    expect(estadoCta({ cantidad: 1, total: 0, gratis: true })).toMatchObject({
      resumen: '1 entrada', valor: 'Gratis', deshabilitado: false,
    })
    expect(estadoCta({ cantidad: 0, total: 0, gratis: true })).toMatchObject({ vacio: true, valor: 'Gratis', resumen: 'Elegí tus entradas' })
  })

  it('evento pago sin tipos: deshabilitado con "Sin entradas"', () => {
    expect(estadoCta({ cantidad: 0, total: 0, gratis: false, sinEntradas: true })).toMatchObject({
      resumen: 'Todavía no hay entradas', valor: '—', accion: 'Sin entradas', deshabilitado: true, nombre: 'Sin entradas',
    })
  })

  it('recién agregado: confirma y ofrece "Ver carrito", por encima de cualquier otro estado', () => {
    expect(estadoCta({ cantidad: 0, total: 0, gratis: false, agregado: '2 × General' })).toMatchObject({
      resumen: 'Listo, están en tu carrito', valor: '2 × General', accion: 'Ver carrito', deshabilitado: false,
      confirmado: true, nombre: 'Listo, están en tu carrito. Ver carrito',
    })
  })
})

describe('CtaTalon', () => {
  const base = { resumen: '2 entradas', valor: '$18.000', accion: 'Agregar', nombre: 'Agregar 2 entradas al carrito por $18.000' }

  it('es un único botón cuyo nombre accesible describe la acción completa', () => {
    render(<CtaTalon {...base} />)
    const boton = screen.getByRole('button', { name: 'Agregar 2 entradas al carrito por $18.000' })
    expect(boton).toBeEnabled()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    // las partes visuales no se leen aparte (el nombre ya las dice)
    expect(boton.querySelector('.ui-cta-talon__resumen')).toHaveAttribute('aria-hidden', 'true')
    expect(boton.querySelector('.ui-cta-talon__accion')).toHaveAttribute('aria-hidden', 'true')
  })

  it('muestra el resumen, el total y la acción de la punta', () => {
    render(<CtaTalon {...base} />)
    expect(screen.getByText('2 entradas')).toBeInTheDocument()
    expect(screen.getAllByText('$18.000').length).toBeGreaterThan(0)
    expect(screen.getByText('Agregar')).toBeInTheDocument()
  })

  it('al tocarlo llama a onClick; deshabilitado no', async () => {
    const onClick = vi.fn()
    const { rerender } = render(<CtaTalon {...base} onClick={onClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
    rerender(<CtaTalon {...base} onClick={onClick} deshabilitado />)
    expect(screen.getByRole('button')).toBeDisabled()
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('el estado vacío se marca para el CSS y el haz queda apagado', () => {
    const { container } = render(<BotonComprar tema="dark" {...base} vacio />)
    expect(container.querySelector('.ui-cta-talon')).toHaveAttribute('data-vacio')
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })

  it('el estado confirmado se marca para el CSS (resumen verde y punta hundida)', () => {
    const { container } = render(<CtaTalon {...base} confirmado />)
    expect(container.querySelector('.ui-cta-talon')).toHaveAttribute('data-confirmado')
  })

  it('el foco se dibuja en un envoltorio sin máscara', () => {
    const { container } = render(<CtaTalon {...base} />)
    expect(container.firstChild).toHaveClass('ui-cta-talon__envoltorio')
    expect(container.firstChild.querySelector('.ui-cta-talon')).not.toBeNull()
  })
})

describe('BotonComprar', () => {
  const props = { resumen: '1 entrada', valor: '$9.000', accion: 'Agregar', nombre: 'Agregar 1 entrada al carrito por $9.000' }

  it('envuelve el CTA talón en el haz pulse-inner, activo solo si está habilitado', () => {
    const { rerender } = render(<BotonComprar tema="dark" {...props} />)
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-size', 'pulse-inner')
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'true')
    expect(screen.getByTestId('haz-cta')).toContainElement(screen.getByRole('button', { name: props.nombre }))
    rerender(<BotonComprar tema="dark" {...props} deshabilitado />)
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })

  it('el estado recién agregado apaga el haz', () => {
    render(<BotonComprar tema="dark" {...props} confirmado />)
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })
})
