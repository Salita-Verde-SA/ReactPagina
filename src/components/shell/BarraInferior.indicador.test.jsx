import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Link } from 'react-router-dom'

vi.mock('../../hooks/useNoLeidosChat', () => ({ useNoLeidosChat: () => 0 }))

import BarraInferior from './BarraInferior'

function montar(ruta = '/', props = {}) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Link to="/carrito">ir-carrito</Link>
      <BarraInferior foto="" cantidadCarrito={0} onCerrar={vi.fn()} buscando={false} onBuscar={vi.fn()} {...props} />
    </MemoryRouter>
  )
}
const gota = (c) => c.querySelector('.ui-barra-inferior__gota')

describe('BarraInferior: indicador líquido', () => {
  it('Inicio es el primer ítem y está activo en /', () => {
    montar('/')
    const barra = screen.getByRole('navigation', { name: 'Barra inferior' })
    const inicio = screen.getByRole('link', { name: 'Inicio' })
    expect(barra.querySelector('.ui-barra-inferior__item')).toBe(inicio)
    expect(inicio).toHaveAttribute('aria-current', 'page')
  })

  it.each([
    ['/', '0'],
    ['/mensajes', '2'],
    ['/carrito', '3'],
    ['/perfil', '4'],
  ])('la gota queda en el ítem de %s', (ruta, indice) => {
    const { container } = montar(ruta)
    expect(gota(container)).toHaveAttribute('data-indice', indice)
    expect(gota(container)).not.toHaveAttribute('data-oculta')
  })

  it('con Buscar abierto la gota va al ítem 1', () => {
    const { container } = montar('/', { buscando: true })
    expect(gota(container)).toHaveAttribute('data-indice', '1')
  })

  it('en una ruta fuera de la barra la gota se oculta', () => {
    const { container } = montar('/evento/1')
    expect(gota(container)).toHaveAttribute('data-oculta', 'true')
  })

  it('sigue la ruta aunque cambie sin tocar la barra (atrás o enlaces ajenos)', async () => {
    const { container } = montar('/')
    expect(gota(container)).toHaveAttribute('data-indice', '0')
    await userEvent.click(screen.getByText('ir-carrito'))
    expect(gota(container)).toHaveAttribute('data-indice', '3')
  })

  it('la gota es decorativa (aria-hidden) y no marca viaje en el primer render', () => {
    const { container } = montar('/mensajes')
    expect(gota(container)).toHaveAttribute('aria-hidden', 'true')
    expect(gota(container).querySelector('.ui-barra-inferior__gota-cuerpo')).not.toHaveClass('ui-barra-inferior__gota-cuerpo--viaja')
  })

  it('al cambiar de ítem el cuerpo anima el estiramiento', async () => {
    const { container } = montar('/')
    await userEvent.click(screen.getByText('ir-carrito'))
    expect(gota(container).querySelector('.ui-barra-inferior__gota-cuerpo')).toHaveClass('ui-barra-inferior__gota-cuerpo--viaja')
  })
})

describe('BarraInferior: gota dentro de la píldora', () => {
  it('en los extremos marca data-extremo y estira hacia el centro', async () => {
    const { container } = montar('/')
    expect(gota(container)).toHaveAttribute('data-extremo', 'true')
    await userEvent.click(screen.getByText('ir-carrito'))
    expect(gota(container)).not.toHaveAttribute('data-extremo')
    expect(gota(container).querySelector('.ui-barra-inferior__gota-cuerpo')).toHaveAttribute('data-origen', 'left')
  })
})
