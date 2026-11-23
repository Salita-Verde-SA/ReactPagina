import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TarjetaEventoChat from './TarjetaEventoChat'

const AHORA = new Date('2026-11-23T12:00:00')

const evento = (extra = {}) => ({
  id: 'e1',
  titulo: 'Neon Nights: techno hasta el amanecer',
  fechaEvento: '2026-11-28T23:30:00',
  horaEvento: '23:30',
  lugarNombre: 'Club Vértigo',
  portada: '/img/p.jpg',
  ...extra,
})

const montar = (props = {}) =>
  render(
    <MemoryRouter>
      <TarjetaEventoChat evento={evento()} propia={false} ahora={AHORA} {...props} />
    </MemoryRouter>
  )

describe('TarjetaEventoChat: evento disponible', () => {
  it('es un enlace a /evento/{id} con foto, fecha, título, "hora en lugar" y "Ver evento"', () => {
    const { container } = montar()
    const tarjeta = screen.getByRole('link', { name: /Neon Nights/ })
    expect(tarjeta).toHaveAttribute('href', '/evento/e1')
    expect(container.querySelector('.tarjeta-evento-chat__foto img')).toHaveAttribute('src', '/img/p.jpg')
    expect(container.querySelector('.tarjeta-evento-chat__foto')).toHaveTextContent(/sáb 28 nov/i)
    expect(screen.getByText('Neon Nights: techno hasta el amanecer')).toBeInTheDocument()
    expect(screen.getByText('23:30 en Club Vértigo')).toBeInTheDocument()
    expect(screen.getByText('Ver evento')).toBeInTheDocument()
  })

  it('las ajenas van a la izquierda y las propias a la derecha con borde verde', () => {
    const { container, rerender } = montar()
    expect(container.querySelector('.tarjeta-evento-chat')).toHaveClass('tarjeta-evento-chat--otra')
    rerender(
      <MemoryRouter>
        <TarjetaEventoChat evento={evento()} propia ahora={AHORA} />
      </MemoryRouter>
    )
    expect(container.querySelector('.tarjeta-evento-chat')).toHaveClass('tarjeta-evento-chat--mia')
  })

  it('el texto opcional se muestra como texto plano, sin interpretar HTML ni enlazar', () => {
    const { container } = montar({ texto: '<b>¿Vamos?</b> https://x.com' })
    expect(screen.getByText('<b>¿Vamos?</b> https://x.com')).toBeInTheDocument()
    expect(container.querySelector('.tarjeta-evento-chat__texto b')).toBeNull()
    expect(container.querySelectorAll('a')).toHaveLength(1) // solo la tarjeta
  })

  it('sin texto no dibuja el párrafo de texto', () => {
    const { container } = montar()
    expect(container.querySelector('.tarjeta-evento-chat__texto')).toBeNull()
  })

  it('sin hora muestra solo el lugar y sin lugar solo la hora', () => {
    const { rerender } = montar({ evento: evento({ horaEvento: null }) })
    expect(screen.getByText('en Club Vértigo')).toBeInTheDocument()
    rerender(
      <MemoryRouter>
        <TarjetaEventoChat evento={evento({ lugarNombre: null })} ahora={AHORA} />
      </MemoryRouter>
    )
    expect(screen.getByText('23:30')).toBeInTheDocument()
  })

  it('sin portada usa la imagen de respaldo del evento', () => {
    const { container } = montar({ evento: evento({ portada: '' }) })
    expect(container.querySelector('.tarjeta-evento-chat__foto img').getAttribute('src')).toMatch(/\/img\//)
  })
})

describe('TarjetaEventoChat: evento pasado', () => {
  it('dice "Ya pasó", no ofrece "Ver evento" y no enlaza', () => {
    const { container } = montar({ evento: evento({ fechaEvento: '2026-11-20T23:30:00' }) })
    expect(screen.getByText('Ya pasó')).toBeInTheDocument()
    expect(screen.queryByText('Ver evento')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.querySelector('.tarjeta-evento-chat')).toHaveClass('tarjeta-evento-chat--pasado')
    expect(screen.getByText('Neon Nights: techno hasta el amanecer')).toBeInTheDocument()
  })

  it('un evento de hoy más tarde todavía no pasó', () => {
    montar({ evento: evento({ fechaEvento: '2026-11-23T23:30:00' }) })
    expect(screen.queryByText('Ya pasó')).toBeNull()
    expect(screen.getByText('Ver evento')).toBeInTheDocument()
  })

  it('una fecha ausente o inválida no cuenta como pasado', () => {
    montar({ evento: evento({ fechaEvento: null }) })
    expect(screen.queryByText('Ya pasó')).toBeNull()
    expect(screen.getByText('Ver evento')).toBeInTheDocument()
  })
})

describe('TarjetaEventoChat: evento no disponible', () => {
  it('con evento null muestra el reemplazo neutro sin foto, título ni enlace', () => {
    const { container } = montar({ evento: null })
    expect(screen.getByText('Este evento ya no está disponible.')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('.tarjeta-evento-chat')).toHaveClass('tarjeta-evento-chat--vacia')
  })

  it('el reemplazo conserva el texto del mensaje si lo hay', () => {
    montar({ evento: null, texto: '¿Vamos?' })
    expect(screen.getByText('¿Vamos?')).toBeInTheDocument()
    expect(screen.getByText('Este evento ya no está disponible.')).toBeInTheDocument()
  })
})
