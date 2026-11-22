import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('../services/api', () => ({ construirUrl: (r) => `/api${r}` }))

import AmigosAsistiran from './AmigosAsistiran'

const NOMBRES = ['Ana', 'Beto', 'Caro', 'Dani', 'Eli', 'Fede']
const amigos = (n) => NOMBRES.slice(0, n).map((nombre, i) => ({ id: `u${i}`, nombre, apellido: 'X', username: nombre.toLowerCase() }))

function pila(n, total = n) {
  const { container } = render(<AmigosAsistiran amigos={amigos(n)} total={total} />)
  return {
    avatares: container.querySelectorAll('.Amigos-que-asistiran .ui-avatar'),
    mas: container.querySelector('.circulo-amigos-adicionales'),
    grupo: screen.getByRole('group'),
  }
}

describe('AmigosAsistiran: pila de avatares', () => {
  it('3 amigos: 3 círculos y sin "+N"', () => {
    const { avatares, mas, grupo } = pila(3)
    expect(avatares).toHaveLength(3)
    expect(mas).toBeNull()
    expect(grupo).toHaveAttribute('aria-label', expect.stringMatching(/^Van Ana X, Beto X y Caro X$/))
  })

  it('5 amigos: 5 círculos y sin "+N"', () => {
    const { avatares, mas } = pila(5)
    expect(avatares).toHaveLength(5)
    expect(mas).toBeNull()
  })

  it('6 amigos: 5 círculos y "+1"', () => {
    const { avatares, mas } = pila(5, 6)
    expect(avatares).toHaveLength(5)
    expect(mas).toHaveTextContent('+1')
  })

  it('11 amigos (5 tarjetas): 5 círculos y "+6", y el texto cita solo a los visibles', () => {
    const { avatares, mas, grupo } = pila(5, 11)
    expect(avatares).toHaveLength(5)
    expect(mas).toHaveTextContent('+6')
    expect(mas).toHaveAttribute('aria-hidden', 'true')
    const etiqueta = grupo.getAttribute('aria-label')
    expect(etiqueta).toMatch(/^Van /)
    expect(etiqueta).toMatch(/ y 6 más$/)
    expect(etiqueta).toContain('Eli')
    expect(etiqueta).not.toContain('Fede')
  })

  it('si llegaran más de 5 tarjetas igual dibuja 5 y suma el resto', () => {
    const { avatares, mas } = pila(6, 6)
    expect(avatares).toHaveLength(5)
    expect(mas).toHaveTextContent('+1')
  })
})
