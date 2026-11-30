import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))

import SeccionEventosPerfil from './SeccionEventosPerfil'

const item = (id, titulo, oculta = false) => ({
  publicacion: { id, titulo, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '/img/Generos/TECHNO.jpg', lugarNombre: 'Club' },
  oculta,
})

function renderSeccion(props) {
  return render(
    <MemoryRouter>
      <SeccionEventosPerfil titulo="Próximas salidas" items={[]} {...props} />
    </MemoryRouter>
  )
}

describe('SeccionEventosPerfil (Ver fotos)', () => {
  const conAlbum = (id, titulo, albumId) => ({ ...item(id, titulo), albumId })

  it('un ítem con albumId ofrece "Ver fotos" hacia el álbum en el perfil propio', () => {
    renderSeccion({ items: [conAlbum('e1', 'Techno Fest', 'al1'), conAlbum('e2', 'Rock Night', null)], propia: true })
    const enlaces = screen.getAllByRole('link', { name: 'Ver fotos' })
    expect(enlaces).toHaveLength(1)
    expect(enlaces[0]).toHaveAttribute('href', '/perfil?album=al1')
  })

  it('en el perfil de otra persona el enlace apunta a su perfil', () => {
    renderSeccion({ items: [conAlbum('e1', 'Techno Fest', 'al1')], perfilBase: '/perfil/ana' })
    expect(screen.getByRole('link', { name: 'Ver fotos' })).toHaveAttribute('href', '/perfil/ana?album=al1')
  })

  it('sin albumId no hay enlace', () => {
    renderSeccion({ items: [item('e1', 'Techno Fest')] })
    expect(screen.queryByRole('link', { name: 'Ver fotos' })).toBeNull()
  })
})

describe('SeccionEventosPerfil', () => {
  it('muestra el título como h2 y una tarjeta por evento', () => {
    renderSeccion({ items: [item('e1', 'Techno Fest'), item('e2', 'Rock Night')] })
    expect(screen.getByRole('heading', { level: 2, name: 'Próximas salidas' })).toBeInTheDocument()
    expect(screen.getByText('Techno Fest')).toBeInTheDocument()
    expect(screen.getByText('Rock Night')).toBeInTheDocument()
  })

  it('en el perfil propio marca con candado las ocultas y en el ajeno nunca', () => {
    const { unmount } = renderSeccion({ items: [item('e1', 'Secreto', true), item('e2', 'Público')], propia: true })
    expect(screen.getAllByRole('img', { name: 'Oculta para los demás' })).toHaveLength(1)
    unmount()
    renderSeccion({ items: [item('e1', 'Secreto', true)], propia: false })
    expect(screen.queryByRole('img', { name: 'Oculta para los demás' })).toBeNull()
  })

  it('vacía en el perfil propio muestra el estado vacío accionable; en el ajeno no muestra nada', () => {
    const { container, unmount } = renderSeccion({ propia: true, vacio: { texto: 'Cuando marques que vas, aparece acá.' } })
    expect(screen.getByText('Cuando marques que vas, aparece acá.')).toBeInTheDocument()
    unmount()
    const ajeno = renderSeccion({ propia: false, vacio: { texto: 'x' } })
    expect(ajeno.container).toBeEmptyDOMElement()
    expect(container).toBeDefined()
  })

  it('"Ver más" al final agrega la página siguiente sin repetir eventos y desaparece al llegar al final', async () => {
    const cargarMas = vi.fn().mockResolvedValue({ contenido: [item('e1', 'Repetido'), item('e3', 'Nuevo')], totalPaginas: 2 })
    renderSeccion({ items: [item('e1', 'Repetido'), item('e2', 'Segundo')], hayMas: true, cargarMas })
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }))
    expect(cargarMas).toHaveBeenCalledWith(1)
    expect(await screen.findByText('Nuevo')).toBeInTheDocument()
    expect(screen.getAllByText('Repetido')).toHaveLength(1)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Ver más' })).toBeNull())
  })

  it('un error al cargar más deja el botón para reintentar', async () => {
    const cargarMas = vi.fn().mockRejectedValue(new Error('x'))
    renderSeccion({ items: [item('e1', 'Uno')], hayMas: true, cargarMas })
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ver más' })).toBeEnabled())
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('sin hayMas no ofrece "Ver más"', () => {
    renderSeccion({ items: [item('e1', 'Uno')], hayMas: false })
    expect(screen.queryByRole('button', { name: 'Ver más' })).toBeNull()
  })
})
