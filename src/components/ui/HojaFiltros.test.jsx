import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { rangoHoy, rangoFinde } from '../../utils/fechasFiltro'

let total = 12
const consultas = []
vi.mock('../../hooks/useConteoEventos', () => ({
  useConteoEventos: (filtros, activo) => {
    consultas.push({ filtros, activo })
    return { total, cargando: false }
  },
}))

import HojaFiltros from './HojaFiltros'

const localidades = [
  { id: 'CAPITAL', nombre: 'Capital' },
  { id: 'MAIPU', nombre: 'Maipú' },
]

function Pagina({ abierta, inicial = {}, onAplicar = () => {}, onCerrar = () => {} }) {
  return (
    <>
      <button>Filtros</button>
      <HojaFiltros abierta={abierta} inicial={inicial} localidades={localidades} onAplicar={onAplicar} onCerrar={onCerrar} />
    </>
  )
}

beforeEach(() => {
  total = 12
  consultas.length = 0
})
afterEach(() => {
  document.body.style.overflow = ''
})

const diaSeleccionado = (iso) => document.querySelector(`[data-iso="${iso}"]`)?.closest('td')?.getAttribute('aria-selected')

describe('HojaFiltros', () => {
  it('cerrada no renderiza nada', () => {
    render(<Pagina abierta={false} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('abierta: diálogo modal "Filtros" con sus secciones', () => {
    render(<Pagina abierta />)
    const dialogo = screen.getByRole('dialog', { name: 'Filtros' })
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    expect(within(dialogo).getByRole('group', { name: 'Tipo de lugar' })).toBeInTheDocument()
    expect(within(dialogo).getByRole('group', { name: 'Fecha' })).toBeInTheDocument()
    expect(within(dialogo).getByRole('slider', { name: 'Precio máximo' })).toBeInTheDocument()
    expect(within(dialogo).getByRole('grid')).toBeInTheDocument()
    expect(within(dialogo).queryByLabelText('Desde')).toBeNull()
    expect(within(dialogo).getByLabelText('Localidad')).toBeInTheDocument()
    expect(within(dialogo).getByRole('option', { name: 'Todas' })).toBeInTheDocument()
  })

  it('mueve el foco dentro, bloquea el scroll del body y lo restaura al cerrar', () => {
    const { rerender } = render(<Pagina abierta={false} />)
    screen.getByRole('button', { name: 'Filtros' }).focus()
    rerender(<Pagina abierta />)
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement)
    expect(document.body.style.overflow).toBe('hidden')
    rerender(<Pagina abierta={false} />)
    expect(document.body.style.overflow).toBe('')
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveFocus()
  })

  it('Escape, el botón Cerrar y el fondo cierran', async () => {
    const onCerrar = vi.fn()
    const { container } = render(<Pagina abierta onCerrar={onCerrar} />)
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar filtros' }))
    expect(onCerrar).toHaveBeenCalledTimes(2)
    await userEvent.click(document.querySelector('.ui-hoja__fondo'))
    expect(onCerrar).toHaveBeenCalledTimes(3)
    expect(container).toBeTruthy()
  })

  it('Tab no sale del diálogo (foco atrapado)', async () => {
    render(<Pagina abierta />)
    const dialogo = screen.getByRole('dialog')
    for (let i = 0; i < 60; i++) {
      await userEvent.tab()
      expect(dialogo).toContainElement(document.activeElement)
    }
  })

  it('elegir un tipo muestra sus géneros; elegir uno actualiza el conteo en vivo', async () => {
    render(<Pagina abierta />)
    await userEvent.click(screen.getByRole('button', { name: 'Boliches' }))
    const generos = screen.getByRole('group', { name: 'Géneros' })
    await userEvent.click(within(generos).getByRole('button', { name: 'Techno' }))
    const ultima = consultas.at(-1)
    expect(ultima.activo).toBe(true)
    expect(ultima.filtros).toEqual({ tipoLugar: 'BOLICHE', genero: 'techno' })
  })

  it('"Hoy" y "Este finde" completan las fechas', async () => {
    render(<Pagina abierta />)
    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(diaSeleccionado(rangoHoy().desde)).toBe('true')
    expect(screen.getByRole('button', { name: 'Hoy' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Este finde' }))
    expect(diaSeleccionado(rangoFinde().desde)).toBe('true')
    expect(diaSeleccionado(rangoFinde().hasta)).toBe('true')
  })

  it('el botón principal muestra el conteo (singular y plural) y aplica el borrador', async () => {
    const onAplicar = vi.fn()
    const onCerrar = vi.fn()
    const { rerender } = render(<Pagina abierta onAplicar={onAplicar} onCerrar={onCerrar} />)
    await userEvent.click(screen.getByRole('button', { name: 'Boliches' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ver 12 eventos' }))
    expect(onAplicar).toHaveBeenCalledWith({ tipoLugar: 'BOLICHE' })
    expect(onCerrar).toHaveBeenCalled()
    total = 1
    rerender(<Pagina abierta onAplicar={onAplicar} onCerrar={onCerrar} />)
    expect(screen.getByRole('button', { name: 'Ver 1 evento' })).toBeInTheDocument()
  })

  it('arranca con los filtros actuales y "Limpiar" los vacía', async () => {
    const onAplicar = vi.fn()
    render(<Pagina abierta inicial={{ tipoLugar: 'BAR', precioMax: '5000' }} onAplicar={onAplicar} />)
    expect(screen.getByRole('button', { name: 'Bares' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('slider', { name: 'Precio máximo' })).toHaveAttribute('aria-valuetext', 'Hasta $5.000')
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }))
    expect(screen.getByRole('button', { name: 'Bares' })).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(screen.getByRole('button', { name: /^Ver / }))
    expect(onAplicar).toHaveBeenCalledWith({})
  })

  it('la localidad elegida se incluye en el borrador y en el conteo', async () => {
    const onAplicar = vi.fn()
    render(<Pagina abierta onAplicar={onAplicar} />)
    await userEvent.selectOptions(screen.getByLabelText('Localidad'), 'MAIPU')
    expect(consultas.at(-1).filtros).toEqual({ localidad: 'MAIPU' })
    await userEvent.click(screen.getByRole('button', { name: /^Ver / }))
    expect(onAplicar).toHaveBeenCalledWith({ localidad: 'MAIPU' })
  })
})

describe('HojaFiltros: calendario y precio', () => {
  it('elegir inicio y fin en el calendario llena desde/hasta del borrador', async () => {
    const onAplicar = vi.fn()
    render(<Pagina abierta onAplicar={onAplicar} />)
    const hoy = rangoHoy().desde
    const en = (n) => {
      const d = new Date(`${hoy}T00:00:00Z`)
      d.setUTCDate(d.getUTCDate() + n)
      return d.toISOString().slice(0, 10)
    }
    await userEvent.click(document.querySelector(`[data-iso="${en(1)}"]`))
    await userEvent.click(document.querySelector(`[data-iso="${en(3)}"]`))
    await userEvent.click(screen.getByRole('button', { name: /^Ver / }))
    expect(onAplicar).toHaveBeenCalledWith({ desde: en(1), hasta: en(3) })
  })

  it('el deslizador de precio escribe precioMax y "Sin límite" lo quita', async () => {
    const onAplicar = vi.fn()
    render(<Pagina abierta onAplicar={onAplicar} />)
    const slider = screen.getByRole('slider', { name: 'Precio máximo' })
    slider.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.click(screen.getByRole('button', { name: /^Ver / }))
    expect(onAplicar).toHaveBeenLastCalledWith({ precioMax: '20000' })
    slider.focus()
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.click(screen.getByRole('button', { name: /^Ver / }))
    expect(onAplicar).toHaveBeenLastCalledWith({})
  })
})
