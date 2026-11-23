import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import SeccionLugaresPerfil from './SeccionLugaresPerfil'

const lugar = (id, nombre) => ({ id, nombre, logo: null, tipo: 'BAR', verificado: false })

function renderSeccion(props) {
  return render(
    <MemoryRouter>
      <SeccionLugaresPerfil titulo="Lugares que sigo" {...props} />
    </MemoryRouter>
  )
}

describe('SeccionLugaresPerfil', () => {
  it('muestra una ficha por lugar seguido, enlazada al lugar', () => {
    renderSeccion({ lugares: [lugar('L1', 'Uno'), lugar('L2', 'Dos')] })
    expect(screen.getByRole('heading', { level: 2, name: 'Lugares que sigo' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Uno/ })).toHaveAttribute('href', '/lugar/L1')
    expect(screen.getByRole('link', { name: /Dos/ })).toHaveAttribute('href', '/lugar/L2')
  })

  it('en lugares frecuentes muestra cuántas veces fue, con singular y plural', () => {
    renderSeccion({ titulo: 'Lugares donde más fui', frecuentes: [{ lugar: lugar('L1', 'Uno'), veces: 3 }, { lugar: lugar('L2', 'Dos'), veces: 1 }] })
    expect(screen.getByText('3 veces')).toBeInTheDocument()
    expect(screen.getByText('1 vez')).toBeInTheDocument()
  })

  it('vacía: el dueño ve la pista accionable y un tercero no ve nada', () => {
    const vacio = { texto: 'Todavía no seguís ningún lugar.', accion: 'Buscar lugares', to: '/buscar?tipo=lugares' }
    const { unmount } = renderSeccion({ lugares: [], propia: true, vacio })
    expect(screen.getByText('Todavía no seguís ningún lugar.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buscar lugares' })).toHaveAttribute('href', '/buscar?tipo=lugares')
    unmount()
    const ajeno = renderSeccion({ lugares: [], propia: false, vacio })
    expect(ajeno.container).toBeEmptyDOMElement()
  })

  it('"Ver más" agrega la página siguiente de lugares', async () => {
    const cargarMas = vi.fn().mockResolvedValue({ contenido: [lugar('L3', 'Tres')], totalPaginas: 2 })
    renderSeccion({ lugares: [lugar('L1', 'Uno')], hayMas: true, cargarMas })
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }))
    expect(await screen.findByRole('link', { name: /Tres/ })).toBeInTheDocument()
    expect(cargarMas).toHaveBeenCalledWith(1)
  })
})
