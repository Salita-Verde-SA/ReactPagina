import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CalendarioRango from './CalendarioRango'

const HOY = '2026-11-21'

function Controlado({ inicial = {}, onCambio = () => {}, ...props }) {
  const [rango, setRango] = useState(inicial)
  return (
    <CalendarioRango
      hoy={HOY}
      min={HOY}
      {...rango}
      {...props}
      onCambio={(r) => {
        setRango(r)
        onCambio(r)
      }}
    />
  )
}

const dia = (nombre) => screen.getByRole('button', { name: nombre })

describe('CalendarioRango', () => {
  it('muestra el mes, la fila Lun..Dom y una rejilla ARIA con etiquetas accesibles', () => {
    render(<Controlado />)
    expect(screen.getByRole('heading', { name: 'noviembre de 2026' })).toBeInTheDocument()
    expect(screen.getByRole('grid', { name: 'noviembre de 2026' })).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'])
    expect(dia('sábado 21 de noviembre')).toHaveAttribute('aria-current', 'date')
  })

  it('los días pasados están deshabilitados y "Mes anterior" también en el mes mínimo', () => {
    render(<Controlado />)
    expect(dia('viernes 20 de noviembre')).toBeDisabled()
    expect(dia('domingo 22 de noviembre')).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeEnabled()
  })

  it('elegir inicio y fin marca extremos y medio con aria-selected y emite ISO', async () => {
    const alCambiar = vi.fn()
    render(<Controlado onCambio={alCambiar} />)
    await userEvent.click(dia('lunes 23 de noviembre'))
    expect(alCambiar).toHaveBeenLastCalledWith({ desde: '2026-11-23', hasta: undefined })
    await userEvent.click(dia('jueves 26 de noviembre'))
    expect(alCambiar).toHaveBeenLastCalledWith({ desde: '2026-11-23', hasta: '2026-11-26' })
    const celdas = (nombre) => dia(nombre).closest('td')
    expect(celdas('lunes 23 de noviembre')).toHaveAttribute('aria-selected', 'true')
    expect(celdas('lunes 23 de noviembre')).toHaveClass('ui-cal__celda--inicio')
    expect(celdas('martes 24 de noviembre')).toHaveClass('ui-cal__celda--medio')
    expect(celdas('jueves 26 de noviembre')).toHaveClass('ui-cal__celda--fin')
    expect(celdas('viernes 27 de noviembre')).toHaveAttribute('aria-selected', 'false')
  })

  it('un clic anterior al inicio intercambia y un tercer clic reinicia', async () => {
    const alCambiar = vi.fn()
    render(<Controlado inicial={{ desde: '2026-11-25' }} onCambio={alCambiar} />)
    await userEvent.click(dia('lunes 23 de noviembre'))
    expect(alCambiar).toHaveBeenLastCalledWith({ desde: '2026-11-23', hasta: '2026-11-25' })
    await userEvent.click(dia('sábado 28 de noviembre'))
    expect(alCambiar).toHaveBeenLastCalledWith({ desde: '2026-11-28', hasta: undefined })
  })

  it('navega entre meses con los botones circulares', async () => {
    render(<Controlado />)
    await userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(screen.getByRole('heading', { name: 'diciembre de 2026' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(screen.getByRole('heading', { name: 'noviembre de 2026' })).toBeInTheDocument()
  })

  it('teclado: flechas mueven el foco por día y semana, AvPág cambia de mes y Enter elige', async () => {
    const alCambiar = vi.fn()
    render(<Controlado onCambio={alCambiar} />)
    dia('sábado 21 de noviembre').focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(dia('domingo 22 de noviembre')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(dia('domingo 29 de noviembre')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(dia('sábado 28 de noviembre')).toHaveFocus()
    await userEvent.keyboard('{PageDown}')
    expect(screen.getByRole('heading', { name: 'diciembre de 2026' })).toBeInTheDocument()
    expect(dia('lunes 28 de diciembre')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(alCambiar).toHaveBeenLastCalledWith({ desde: '2026-12-28', hasta: undefined })
  })

  it('teclado: la flecha izquierda no sale de los días habilitados', async () => {
    render(<Controlado />)
    dia('sábado 21 de noviembre').focus()
    await userEvent.keyboard('{ArrowLeft}{ArrowUp}')
    expect(dia('sábado 21 de noviembre')).toHaveFocus()
  })

  it('Escape llama a onCerrar', async () => {
    const alCerrar = vi.fn()
    render(<Controlado onCerrar={alCerrar} />)
    dia('sábado 21 de noviembre').focus()
    await userEvent.keyboard('{Escape}')
    expect(alCerrar).toHaveBeenCalledTimes(1)
  })

  it('un solo día del roving tabindex es tabulable', () => {
    render(<Controlado />)
    const tabulables = within(screen.getByRole('grid')).getAllByRole('button').filter((b) => b.tabIndex === 0)
    expect(tabulables).toHaveLength(1)
  })
})
