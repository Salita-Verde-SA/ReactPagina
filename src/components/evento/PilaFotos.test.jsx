import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PilaFotos from './PilaFotos'

// jsdom puede no traer PointerEvent: sin él se pierden las coordenadas del gesto
if (typeof window.PointerEvent === 'undefined') {
  window.PointerEvent = class PointerEvent extends MouseEvent {}
}

const evento = {
  id: 'e1',
  titulo: 'Neon Nights',
  fechaEvento: '2026-11-28T23:30:00',
  horaEvento: '23:30',
  imagenPortada: '/img/p.jpg',
  imagenes: ['/img/a.jpg', '/img/b.jpg', '/img/c.jpg', '/img/d.jpg'],
}

const figuras = (contenedor) => [...contenedor.querySelectorAll('.ui-pila__foto')]
const activa = (contenedor) => contenedor.querySelector('.ui-pila__foto[data-d="0"] img')

function simularMovimientoReducido(reducido) {
  window.matchMedia = vi.fn((consulta) => ({
    matches: reducido && consulta.includes('reduce'),
    media: consulta,
    addEventListener() {},
    removeEventListener() {},
  }))
}

beforeEach(() => simularMovimientoReducido(false))
afterEach(() => vi.useRealTimers())

describe('PilaFotos: contenido', () => {
  it('la activa inicial es la portada, con su alt "título, foto n de total"', () => {
    const { container } = render(<PilaFotos evento={evento} />)
    expect(activa(container)).toHaveAttribute('src', '/img/p.jpg')
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 1 de 5')
  })

  it('renderiza solo la activa y sus vecinas inmediatas; las vecinas son decorativas', async () => {
    const { container } = render(<PilaFotos evento={evento} />)
    expect(figuras(container)).toHaveLength(2) // 0 (activa) y 1 (vecina abajo)
    await userEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }))
    const visibles = figuras(container)
    expect(visibles).toHaveLength(3) // 1, 2 y 3
    const vecinas = visibles.filter((f) => f.dataset.d !== '0')
    expect(vecinas).toHaveLength(2)
    for (const vecina of vecinas) {
      expect(vecina).toHaveAttribute('aria-hidden', 'true')
      expect(vecina.querySelector('img')).toHaveAttribute('alt', '')
    }
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 3 de 5')
  })

  it('muestra la fecha del evento a la izquierda (día de la semana, día, mes y hora)', () => {
    const { container } = render(<PilaFotos evento={evento} />)
    const fecha = container.querySelector('.ui-pila__fecha')
    expect(fecha).toHaveTextContent(/sáb/i)
    expect(within(fecha).getByText('28')).toBeInTheDocument()
    expect(fecha).toHaveTextContent(/nov/i)
    expect(fecha).toHaveTextContent('23:30')
  })

  it('sin fecha válida no dibuja la columna de fecha pero sí la pila', () => {
    const { container } = render(<PilaFotos evento={{ ...evento, fechaEvento: null }} />)
    expect(container.querySelector('.ui-pila__fecha')).toBeNull()
    expect(activa(container)).not.toBeNull()
  })

  it('es un carrusel accesible con contador y riel de posición', () => {
    const { container } = render(<PilaFotos evento={evento} />)
    const grupo = screen.getByRole('group', { name: 'Fotos del evento' })
    expect(grupo).toHaveAttribute('aria-roledescription', 'carrusel')
    expect(grupo).toHaveAttribute('tabindex', '0')
    expect(container.querySelector('.ui-pila__cuenta')).toHaveTextContent('1/5')
    expect(container.querySelectorAll('.ui-pila__riel i')).toHaveLength(5)
    expect(container.querySelector('.ui-pila__riel i.on')).not.toBeNull()
  })
})

describe('PilaFotos: navegación', () => {
  it('los botones mueven una foto y se deshabilitan en los extremos; se anuncia "Foto n de total"', async () => {
    const { container } = render(<PilaFotos evento={{ ...evento, imagenes: ['/img/a.jpg'] }} />)
    const anterior = screen.getByRole('button', { name: 'Foto anterior' })
    const siguiente = screen.getByRole('button', { name: 'Foto siguiente' })
    expect(anterior).toBeDisabled()
    expect(siguiente).toBeEnabled()
    await userEvent.click(siguiente)
    expect(container.querySelector('.ui-pila__cuenta')).toHaveTextContent('2/2')
    expect(siguiente).toBeDisabled()
    expect(anterior).toBeEnabled()
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Foto 2 de 2')
    await userEvent.click(anterior)
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 1 de 2')
  })

  it('teclado: ↓ avanza, Fin salta al final, Inicio vuelve al principio, ↑ retrocede', async () => {
    const { container } = render(<PilaFotos evento={{ ...evento, imagenes: ['/img/a.jpg', '/img/b.jpg'] }} />)
    const grupo = screen.getByRole('group', { name: 'Fotos del evento' })
    grupo.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 2 de 3')
    await userEvent.keyboard('{End}')
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 3 de 3')
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Foto 3 de 3')
    await userEvent.keyboard('{ArrowDown}') // sin vuelta
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 3 de 3')
    await userEvent.keyboard('{ArrowUp}')
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 2 de 3')
    await userEvent.keyboard('{Home}')
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 1 de 3')
  })

  it('las flechas ← y → también cambian de foto', async () => {
    const { container } = render(<PilaFotos evento={evento} />)
    screen.getByRole('group', { name: 'Fotos del evento' }).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 3 de 5')
    await userEvent.keyboard('{ArrowLeft}')
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 2 de 5')
  })

  it('rueda: una foto por gesto con enfriamiento de 350 ms', () => {
    vi.useFakeTimers()
    vi.setSystemTime(10_000)
    const { container } = render(<PilaFotos evento={evento} />)
    const grupo = screen.getByRole('group', { name: 'Fotos del evento' })
    fireEvent.wheel(grupo, { deltaY: 100 })
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 2 de 5')
    fireEvent.wheel(grupo, { deltaY: 100 }) // enfriando
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 2 de 5')
    vi.setSystemTime(10_000 + 400)
    fireEvent.wheel(grupo, { deltaY: 100 })
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 3 de 5')
    vi.setSystemTime(10_000 + 800)
    fireEvent.wheel(grupo, { deltaY: -100 })
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 2 de 5')
  })

  it('rueda en el extremo no cambia la foto ni bloquea el scroll de la página', () => {
    vi.useFakeTimers()
    vi.setSystemTime(10_000)
    const { container } = render(<PilaFotos evento={{ ...evento, imagenes: [] }} />)
    // una sola foto: no hay pila; con dos fotos, primero en el extremo superior
    const { container: dos } = render(<PilaFotos evento={{ ...evento, imagenes: ['/img/a.jpg'] }} />)
    const grupo = within(dos).getByRole('group', { name: 'Fotos del evento' })
    const sinPrevenir = fireEvent.wheel(grupo, { deltaY: -100 }) // arriba de la primera
    expect(sinPrevenir).toBe(true) // true = no se llamó a preventDefault
    expect(activa(dos)).toHaveAttribute('alt', 'Neon Nights, foto 1 de 2')
    const previno = fireEvent.wheel(grupo, { deltaY: 100 }) // hay siguiente: el gesto es de la pila
    expect(previno).toBe(false)
    vi.setSystemTime(10_000 + 400)
    const alFinal = fireEvent.wheel(grupo, { deltaY: 100 }) // ya en la última: scroll normal
    expect(alFinal).toBe(true)
    expect(activa(dos)).toHaveAttribute('alt', 'Neon Nights, foto 2 de 2')
    expect(container).toBeTruthy()
  })

  it('swipe vertical de más de 40 px sobre la foto activa cambia de foto; uno corto no', () => {
    const { container } = render(<PilaFotos evento={evento} />)
    const foto = container.querySelector('.ui-pila__foto[data-d="0"]')
    fireEvent.pointerDown(foto, { clientY: 300, pointerId: 1 })
    fireEvent.pointerUp(foto, { clientY: 280, pointerId: 1 }) // 20 px
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 1 de 5')
    fireEvent.pointerDown(foto, { clientY: 300, pointerId: 1 })
    fireEvent.pointerUp(foto, { clientY: 240, pointerId: 1 }) // 60 px hacia arriba: siguiente
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 2 de 5')
    const nueva = container.querySelector('.ui-pila__foto[data-d="0"]')
    fireEvent.pointerDown(nueva, { clientY: 100, pointerId: 1 })
    fireEvent.pointerUp(nueva, { clientY: 160, pointerId: 1 }) // 60 px hacia abajo: anterior
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights, foto 1 de 5')
  })
})

describe('PilaFotos: foto única y movimiento reducido', () => {
  it('con una sola foto no hay botones, contador, riel ni gestos', () => {
    vi.useFakeTimers()
    const { container } = render(<PilaFotos evento={{ ...evento, imagenes: [] }} />)
    expect(screen.queryByRole('button', { name: 'Foto anterior' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Foto siguiente' })).toBeNull()
    expect(container.querySelector('.ui-pila__cuenta')).toBeNull()
    expect(container.querySelector('.ui-pila__riel')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Fotos del evento' })).toBeNull()
    expect(figuras(container)).toHaveLength(1)
    expect(activa(container)).toHaveAttribute('alt', 'Neon Nights')
    expect(container.querySelector('.ui-pila__fecha')).not.toBeNull()
    expect(container.querySelector('.ui-pila')).toHaveClass('ui-pila--una')
  })

  it('un evento sin portada ni imágenes muestra el placeholder como foto única', () => {
    const { container } = render(<PilaFotos evento={{ id: 'e2', titulo: 'Sin foto' }} />)
    expect(figuras(container)).toHaveLength(1)
    expect(activa(container)).toHaveAttribute('src', expect.stringContaining('/img/'))
  })

  it('con movimiento reducido usa la clase sin giro ni profundidad', () => {
    simularMovimientoReducido(true)
    const { container } = render(<PilaFotos evento={evento} />)
    expect(container.querySelector('.ui-pila')).toHaveClass('ui-pila--reducido')
  })

  it('sin la preferencia no lleva la clase de movimiento reducido', () => {
    const { container } = render(<PilaFotos evento={evento} />)
    expect(container.querySelector('.ui-pila')).not.toHaveClass('ui-pila--reducido')
  })
})
