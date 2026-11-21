import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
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
  Element.prototype.scrollBy = vi.fn(function scrollBy({ left }) {
    medidas.scrollLeft += left
  })
})

afterEach(() => {
  for (const clave of ['scrollWidth', 'clientWidth', 'scrollLeft']) {
    if (originales[clave]) Object.defineProperty(HTMLElement.prototype, clave, originales[clave])
    else delete HTMLElement.prototype[clave]
  }
  delete Element.prototype.scrollBy
})

function renderCarrusel() {
  return render(
    <MemoryRouter>
      <Carrusel titulo="Recomendados" to="/buscar">
        <article>uno</article>
        <article>dos</article>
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

  it('Siguiente desplaza el ancho visible con scroll suave', async () => {
    renderCarrusel()
    await userEvent.click(siguiente())
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' })
  })

  it('Anterior desplaza hacia atrás el ancho visible', async () => {
    renderCarrusel()
    medidas.scrollLeft = 400
    fireEvent.scroll(screen.getByText('uno').parentElement)
    await userEvent.click(anterior())
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: -300, behavior: 'smooth' })
  })

  it('en el extremo final Siguiente queda deshabilitado y no desplaza', async () => {
    renderCarrusel()
    medidas.scrollLeft = 700 // scrollWidth 1000 - clientWidth 300
    fireEvent.scroll(screen.getByText('uno').parentElement)
    expect(siguiente()).toHaveAttribute('aria-disabled', 'true')
    expect(anterior()).toHaveAttribute('aria-disabled', 'false')
    await userEvent.click(siguiente())
    expect(Element.prototype.scrollBy).not.toHaveBeenCalled()
  })

  it('con movimiento reducido el desplazamiento no es animado', async () => {
    reducido = true
    renderCarrusel()
    await userEvent.click(siguiente())
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: 300, behavior: 'auto' })
  })

  it('sin desborde no hay flechas', () => {
    medidas.scrollWidth = 300
    renderCarrusel()
    expect(screen.queryByRole('button', { name: 'Siguiente' })).not.toBeInTheDocument()
  })

  it('las flechas se operan con teclado (son botones enfocables)', async () => {
    renderCarrusel()
    siguiente().focus()
    await userEvent.keyboard('{Enter}')
    expect(Element.prototype.scrollBy).toHaveBeenCalled()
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
