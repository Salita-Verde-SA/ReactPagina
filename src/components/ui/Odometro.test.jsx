import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import Odometro from './Odometro'

function simularMovimientoReducido(reducido) {
  window.matchMedia = vi.fn((consulta) => ({
    matches: reducido && consulta.includes('reduce'),
    media: consulta,
    addEventListener() {},
    removeEventListener() {},
  }))
}

beforeEach(() => simularMovimientoReducido(false))

const columnas = (contenedor) => [...contenedor.querySelectorAll('.ui-odometro__columna')]

describe('Odometro', () => {
  it('el valor final formateado es accesible de inmediato y los dígitos animados son decorativos', () => {
    const { container } = render(<Odometro valor="$18.000" />)
    expect(screen.getByText('$18.000')).toHaveClass('solo-lectores')
    expect(container.querySelector('.ui-odometro__digitos')).toHaveAttribute('aria-hidden', 'true')
  })

  it('cada dígito es una columna 0-9 desplazada a su valor; los separadores no se animan', () => {
    const { container } = render(<Odometro valor="$18.000" />)
    const cols = columnas(container)
    expect(cols).toHaveLength(5) // 1, 8, 0, 0, 0
    expect(cols.map((c) => c.dataset.digito)).toEqual(['1', '8', '0', '0', '0'])
    expect(cols[1].style.transform).toBe('translateY(-8em)')
    expect(cols[0].querySelectorAll('span')).toHaveLength(10)
    expect(container.querySelector('.ui-odometro__digitos').textContent).toContain('$')
    expect(container.querySelector('.ui-odometro__digitos').textContent).toContain('.')
  })

  it('al cambiar el total las columnas se desplazan al nuevo valor (misma columna, nuevo transform)', () => {
    const { container, rerender } = render(<Odometro valor="$9.000" />)
    expect(columnas(container).map((c) => c.dataset.digito)).toEqual(['9', '0', '0', '0'])
    rerender(<Odometro valor="$18.000" />)
    expect(columnas(container).map((c) => c.dataset.digito)).toEqual(['1', '8', '0', '0', '0'])
    expect(screen.getByText('$18.000')).toBeInTheDocument()
  })

  it('un texto sin dígitos ("Gratis") se muestra tal cual', () => {
    const { container } = render(<Odometro valor="Gratis" />)
    expect(columnas(container)).toHaveLength(0)
    expect(screen.getAllByText('Gratis').length).toBeGreaterThan(0)
  })

  it('con movimiento reducido las columnas no tienen transición', () => {
    simularMovimientoReducido(true)
    const { container } = render(<Odometro valor="$18.000" />)
    for (const col of columnas(container)) expect(col.style.transition).toBe('none')
  })

  it('sin la preferencia no se anula la transición (la define el CSS)', () => {
    const { container } = render(<Odometro valor="$18.000" />)
    for (const col of columnas(container)) expect(col.style.transition).toBe('')
  })
})
