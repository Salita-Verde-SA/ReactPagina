import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

let reducido = false
vi.mock('../../hooks/usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: () => reducido }))

import Carrusel from './Carrusel'

// jsdom no calcula layout: se simulan las medidas del contenedor desplazable.
let medidas
const originales = {}

beforeEach(() => {
  reducido = false
  medidas = { scrollWidth: 1000, clientWidth: 300, scrollLeft: 0 }
  for (const clave of ['scrollWidth', 'clientWidth', 'scrollLeft']) {
    originales[clave] = Object.getOwnPropertyDescriptor(HTMLElement.prototype, clave)
    Object.defineProperty(HTMLElement.prototype, clave, {
      configurable: true,
      get() {
        return this.classList?.contains('ui-carrusel') ? medidas[clave] : 0
      },
      set(v) {
        if (this.classList?.contains('ui-carrusel')) medidas[clave] = v
      },
    })
  }
  Element.prototype.scrollBy = vi.fn()
  // Tarjetas de 300 px de ancho alineadas al inicio del contenedor (puntos de encaje cada 300 px).
  originales.rect = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function rect() {
    const padre = this.parentElement
    if (padre?.classList?.contains('ui-carrusel')) {
      const i = [...padre.children].indexOf(this)
      return { left: i * 300 - medidas.scrollLeft, right: 0, top: 0, bottom: 0, width: 300, height: 0 }
    }
    return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }
  }
})

afterEach(() => {
  for (const clave of ['scrollWidth', 'clientWidth', 'scrollLeft']) {
    if (originales[clave]) Object.defineProperty(HTMLElement.prototype, clave, originales[clave])
    else delete HTMLElement.prototype[clave]
  }
  delete Element.prototype.scrollBy
  Element.prototype.getBoundingClientRect = originales.rect
  vi.useRealTimers()
})

function renderCarrusel() {
  return render(
    <MemoryRouter>
      <Carrusel titulo="Recomendados" to="/buscar">
        <article>uno</article>
        <article>dos</article>
        <article>tres</article>
        <article>cuatro</article>
      </Carrusel>
    </MemoryRouter>
  )
}

const anterior = () => screen.getByRole('button', { name: 'Anterior' })
const siguiente = () => screen.getByRole('button', { name: 'Siguiente' })

describe('Carrusel', () => {
  it('muestra el título, "Mostrar todo" y los hijos dentro de una sección', () => {
    renderCarrusel()
    expect(screen.getByRole('heading', { level: 2, name: 'Recomendados' }).closest('section')).not.toBeNull()
    expect(screen.getByRole('link', { name: /mostrar todo/i })).toHaveAttribute('href', '/buscar')
    expect(screen.getByText('uno')).toBeInTheDocument()
  })

  it('al inicio: Anterior deshabilitado (aria-disabled) y Siguiente habilitado', () => {
    renderCarrusel()
    expect(anterior()).toHaveAttribute('aria-disabled', 'true')
    expect(siguiente()).toHaveAttribute('aria-disabled', 'false')
  })

  it('Siguiente desplaza un ancho visible con animación propia (no usa scrollBy nativo)', async () => {
    vi.useFakeTimers()
    renderCarrusel()
    fireEvent.click(siguiente())
    expect(Element.prototype.scrollBy).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(250))
    expect(medidas.scrollLeft).toBeGreaterThan(0)
    expect(medidas.scrollLeft).toBeLessThan(300)
    act(() => vi.advanceTimersByTime(600))
    expect(medidas.scrollLeft).toBe(300)
  })

  it('el desplazamiento termina alineado a una tarjeta aunque el ancho visible no lo sea', async () => {
    vi.useFakeTimers()
    medidas.clientWidth = 400
    renderCarrusel()
    fireEvent.click(siguiente())
    act(() => vi.advanceTimersByTime(800))
    expect(medidas.scrollLeft % 300).toBe(0)
    expect(medidas.scrollLeft).toBe(300)
  })

  it('Anterior desplaza hacia atrás el ancho visible', async () => {
    vi.useFakeTimers()
    renderCarrusel()
    medidas.scrollLeft = 600
    fireEvent.scroll(screen.getByText('uno').parentElement)
    fireEvent.click(anterior())
    act(() => vi.advanceTimersByTime(800))
    expect(medidas.scrollLeft).toBe(300)
  })

  it('en el extremo final Siguiente queda deshabilitado y no desplaza', async () => {
    vi.useFakeTimers()
    renderCarrusel()
    medidas.scrollLeft = 700 // scrollWidth 1000 - clientWidth 300
    fireEvent.scroll(screen.getByText('uno').parentElement)
    expect(siguiente()).toHaveAttribute('aria-disabled', 'true')
    expect(anterior()).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(siguiente())
    act(() => vi.advanceTimersByTime(800))
    expect(medidas.scrollLeft).toBe(700)
  })

  it('con movimiento reducido el desplazamiento es instantáneo', async () => {
    reducido = true
    renderCarrusel()
    await userEvent.click(siguiente())
    expect(medidas.scrollLeft).toBe(300)
  })

  it('durante la animación apaga el encaje y al terminar lo restaura', async () => {
    vi.useFakeTimers()
    renderCarrusel()
    const fila = screen.getByText('uno').parentElement
    fireEvent.click(siguiente())
    expect(fila.style.scrollSnapType).toBe('none')
    act(() => vi.advanceTimersByTime(800))
    expect(fila.style.scrollSnapType).toBe('')
  })

  it('un segundo clic mientras anima continúa hacia el siguiente destino sin saltos', async () => {
    vi.useFakeTimers()
    renderCarrusel()
    fireEvent.click(siguiente())
    act(() => vi.advanceTimersByTime(250))
    const enMedio = medidas.scrollLeft
    fireEvent.click(siguiente())
    expect(medidas.scrollLeft).toBeGreaterThanOrEqual(enMedio)
    act(() => vi.advanceTimersByTime(900))
    expect(medidas.scrollLeft).toBe(600)
  })

  it('la rueda o el toque del usuario cancelan la animación y devuelven el encaje', async () => {
    vi.useFakeTimers()
    renderCarrusel()
    const fila = screen.getByText('uno').parentElement
    fireEvent.click(siguiente())
    act(() => vi.advanceTimersByTime(200))
    fireEvent.wheel(fila)
    const donde = medidas.scrollLeft
    expect(fila.style.scrollSnapType).toBe('')
    act(() => vi.advanceTimersByTime(900))
    expect(medidas.scrollLeft).toBe(donde)

    fireEvent.click(siguiente())
    act(() => vi.advanceTimersByTime(100))
    fireEvent.touchStart(fila)
    const otro = medidas.scrollLeft
    act(() => vi.advanceTimersByTime(900))
    expect(medidas.scrollLeft).toBe(otro)
  })

  it('sin desborde no hay flechas', () => {
    medidas.scrollWidth = 300
    renderCarrusel()
    expect(screen.queryByRole('button', { name: 'Siguiente' })).not.toBeInTheDocument()
  })

  it('las flechas se operan con teclado (son botones enfocables)', async () => {
    reducido = true
    renderCarrusel()
    siguiente().focus()
    await userEvent.keyboard('{Enter}')
    expect(medidas.scrollLeft).toBe(300)
  })
})

describe('Carrusel — subtítulo', () => {
  it('pasa el subtítulo a la cabecera de la sección', () => {
    render(
      <MemoryRouter>
        <Carrusel titulo="Recomendados" subtitulo="Elegidos para vos"><div>a</div></Carrusel>
      </MemoryRouter>
    )
    expect(screen.getByText('Elegidos para vos')).toHaveClass('ui-seccion-cabecera__sub')
  })
})
