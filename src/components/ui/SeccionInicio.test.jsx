import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))

import SeccionInicio from './SeccionInicio'

const evento = (id, titulo) => ({ id, titulo, fechaEvento: '2026-11-28T22:00:00', horaEvento: '22:00', precioMinimo: 0, lugarNombre: 'Sala', likes: 1 })

const seccion = (presentacion, extra = {}) => ({
  id: 's1',
  titulo: 'Este finde',
  subtitulo: 'Catas de viernes a domingo',
  presentacion,
  verTodo: null,
  eventos: [evento('e1', 'Uno'), evento('e2', 'Dos')],
  lugares: null,
  ...extra,
})

const montar = (s) => render(<MemoryRouter><SeccionInicio seccion={s} /></MemoryRouter>)

describe('SeccionInicio', () => {
  it('muestra el título como h2 y el subtítulo', () => {
    montar(seccion('CARRUSEL'))
    expect(screen.getByRole('heading', { level: 2, name: 'Este finde' })).toBeInTheDocument()
    expect(screen.getByText('Catas de viernes a domingo')).toBeInTheDocument()
  })

  it('BLOQUES dibuja la grilla de bloques con las tarjetas', () => {
    const { container } = montar(seccion('BLOQUES'))
    expect(container.querySelector('.ui-bloques')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Uno/ })).toHaveAttribute('href', '/evento/e1')
  })

  it('CARRUSEL dibuja tarjetas horizontales dentro de un carrusel', () => {
    const { container } = montar(seccion('CARRUSEL'))
    expect(container.querySelector('.ui-carrusel .ui-evento--horizontal')).toBeInTheDocument()
  })

  it('AGENDA dibuja filas de agenda', () => {
    const { container } = montar(seccion('AGENDA'))
    expect(container.querySelector('ul.ui-agenda')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('LUGARES dibuja círculos de lugares con su tipo y sin eventos', () => {
    const lugares = [{ id: 'l1', nombre: 'Bodega Los Andes', tipo: 'BODEGA', logo: '/img/b.jpg', verificado: true, video: null }]
    const { container } = montar(seccion('LUGARES', { eventos: null, lugares }))
    const enlace = screen.getByRole('link', { name: /Bodega Los Andes/ })
    expect(enlace).toHaveAttribute('href', '/lugar/l1')
    expect(container.querySelector('.ui-lugares')).toBeInTheDocument()
    expect(within(enlace).getByText('Bodegas')).toBeInTheDocument()
  })

  it('"Mostrar todo" solo aparece si hay verTodo y apunta a /buscar con esos parámetros', () => {
    const { unmount } = montar(seccion('AGENDA'))
    expect(screen.queryByRole('link', { name: 'Mostrar todo' })).not.toBeInTheDocument()
    unmount()
    montar(seccion('AGENDA', { verTodo: { tipoLugar: 'BOLICHE', desde: '2026-11-22', hasta: '2026-11-22' } }))
    const enlace = screen.getByRole('link', { name: 'Mostrar todo' })
    const url = new URL(enlace.getAttribute('href'), 'http://x')
    expect(url.pathname).toBe('/buscar')
    expect(url.searchParams.get('tipoLugar')).toBe('BOLICHE')
    expect(url.searchParams.get('desde')).toBe('2026-11-22')
  })

  it('una sección sin ítems no renderiza nada (sin encabezados vacíos)', () => {
    const { container } = montar(seccion('CARRUSEL', { eventos: [] }))
    expect(container).toBeEmptyDOMElement()
    const otra = render(<MemoryRouter><SeccionInicio seccion={seccion('LUGARES', { eventos: null, lugares: [] })} /></MemoryRouter>)
    expect(otra.container).toBeEmptyDOMElement()
  })
})
