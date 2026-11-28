import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AgendaEventos from './AgendaEventos'

const evento = (id, titulo, extra = {}) => ({
  id,
  titulo,
  fechaEvento: '2026-11-28T22:00:00',
  horaEvento: '22:00',
  precioMinimo: 6000,
  lugarNombre: 'Nikki Club',
  ...extra,
})

const montar = (eventos, props) => render(<MemoryRouter><AgendaEventos eventos={eventos} {...props} /></MemoryRouter>)

describe('AgendaEventos', () => {
  // Reloj fijo antes de la fecha de los eventos: el chip muestra "Sáb 28/11" y no "Hoy"/"Mañana" según el día real
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-11-20T12:00:00')) })
  afterEach(() => { vi.useRealTimers() })

  it('es una lista de enlaces a cada evento con título, hora y precio', () => {
    montar([evento('e1', 'Techno Underground'), evento('e2', 'Fiesta Bresh', { precioMinimo: 0, horaEvento: '23:30' })])
    const lista = screen.getByRole('list')
    const items = within(lista).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    const enlace = within(items[0]).getByRole('link', { name: /Techno Underground/ })
    expect(enlace).toHaveAttribute('href', '/evento/e1')
    expect(within(items[0]).getByText('22:00 h')).toBeInTheDocument()
    expect(within(items[0]).getByText(/6\.000/)).toBeInTheDocument()
    expect(within(items[1]).getByText('Gratis')).toBeInTheDocument()
    expect(within(items[1]).getByText('23:30 h')).toBeInTheDocument()
  })

  it('el nombre del enlace incluye la fecha y el título', () => {
    montar([evento('e1', 'Techno Underground')])
    expect(screen.getByRole('link', { name: /Sáb 28\/11.*Techno Underground/ })).toBeInTheDocument()
  })

  it('omite la hora o el precio cuando faltan, sin dibujar vacíos', () => {
    montar([evento('e1', 'Sin datos', { horaEvento: undefined, precioMinimo: undefined })])
    const item = screen.getByRole('listitem')
    expect(within(item).queryByText(/ h$/)).not.toBeInTheDocument()
    expect(within(item).queryByText(/Gratis|\$/)).not.toBeInTheDocument()
  })

  it('recorta al máximo pedido (5 por defecto)', () => {
    const muchos = Array.from({ length: 8 }, (_, i) => evento(`e${i}`, `Evento ${i}`))
    const { unmount } = montar(muchos)
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    unmount()
    montar(muchos, { maximo: 6 })
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
  })

  it('sin eventos no dibuja la lista', () => {
    montar([])
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('cada fila muestra la foto del evento (alt = título, carga diferida) y el lugar', () => {
    montar([evento('e1', 'Techno Underground', { imagenPortada: '/img/techno.jpg' })])
    const foto = screen.getByRole('img', { name: 'Techno Underground' })
    expect(foto).toHaveAttribute('src', '/img/techno.jpg')
    expect(foto).toHaveAttribute('loading', 'lazy')
    expect(foto.closest('a')).toHaveAttribute('href', '/evento/e1')
    expect(screen.getByText('Nikki Club')).toBeInTheDocument()
  })

  it('sin imagen propia usa la portada por defecto del sitio', () => {
    montar([evento('e2', 'Sin foto', { imagenPortada: '' })])
    expect(screen.getByRole('img', { name: 'Sin foto' })).toHaveAttribute('src')
  })
})
