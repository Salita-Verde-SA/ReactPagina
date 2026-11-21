import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Icono from './Icono'
import IconTile from './IconTile'
import Chip from './Chip'
import Boton from './Boton'
import BotonCircular from './BotonCircular'
import { TIPOS_LUGAR } from '../../utils/catalogos'

describe('Icono', () => {
  it('es decorativo: aria-hidden y hereda el color', () => {
    const { container } = render(<Icono nombre="buscar" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('stroke', 'currentColor')
  })
  it('un nombre desconocido cae a "pin"', () => {
    const { container: a } = render(<Icono nombre="no-existe" />)
    const { container: b } = render(<Icono nombre="pin" />)
    expect(a.innerHTML).toBe(b.innerHTML)
  })
  it('"salir" (persona caminando) tiene dibujo propio, distinto de "play" y del respaldo', () => {
    const html = (n) => render(<Icono nombre={n} />).container.innerHTML
    const salir = html('salir')
    expect(salir).not.toBe(html('pin'))
    expect(salir).not.toBe(html('play'))
  })
  it('dibuja grupos anidados: "salir" agrupa al caminante y separa la luna para animarlos', () => {
    const { container } = render(<Icono nombre="salir" />)
    const grupo = container.querySelector('g.ui-salir__caminante')
    expect(grupo).not.toBeNull()
    expect(grupo.querySelector('circle')).not.toBeNull()
    expect(grupo.querySelectorAll('path').length).toBeGreaterThan(3)
    expect(container.querySelector('.ui-salir__luna')).not.toBeNull()
  })
  it('tiene dibujo propio para tipos de lugar conocidos', () => {
    const { container: a } = render(<Icono nombre="BOLICHE" />)
    const { container: b } = render(<Icono nombre="pin" />)
    expect(a.innerHTML).not.toBe(b.innerHTML)
  })
})

describe('Icono: un dibujo propio por cada tipo de lugar', () => {
  const html = (nombre) => render(<Icono nombre={nombre} />).container.innerHTML

  it('ningún TipoLugar usa el pin genérico', () => {
    const pin = html('pin')
    for (const tipo of TIPOS_LUGAR) expect(html(tipo), tipo).not.toBe(pin)
  })

  it('todos los TipoLugar tienen dibujos distintos entre sí', () => {
    const dibujos = TIPOS_LUGAR.map(html)
    expect(new Set(dibujos).size).toBe(TIPOS_LUGAR.length)
  })
})

describe('IconTile', () => {
  it('es un botón cuyo nombre es la etiqueta y refleja aria-pressed', () => {
    render(<IconTile icono="BAR" etiqueta="Bares" activo />)
    expect(screen.getByRole('button', { name: 'Bares' })).toHaveAttribute('aria-pressed', 'true')
  })
  it('inactivo: aria-pressed false y llama onClick', async () => {
    const onClick = vi.fn()
    render(<IconTile icono="BAR" etiqueta="Bares" onClick={onClick} />)
    const boton = screen.getByRole('button', { name: 'Bares' })
    expect(boton).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(boton)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('Chip', () => {
  it('expone aria-pressed según activo y responde al clic', async () => {
    const onClick = vi.fn()
    const { rerender } = render(<Chip etiqueta="Techno" activo={false} onClick={onClick} />)
    const chip = screen.getByRole('button', { name: 'Techno' })
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(chip)
    expect(onClick).toHaveBeenCalled()
    rerender(<Chip etiqueta="Techno" activo onClick={onClick} />)
    expect(screen.getByRole('button', { name: 'Techno' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('Boton', () => {
  it('aplica la variante y es type=button por defecto', () => {
    render(<Boton variante="peligro">Eliminar</Boton>)
    const b = screen.getByRole('button', { name: 'Eliminar' })
    expect(b).toHaveClass('ui-boton', 'ui-boton--peligro')
    expect(b).toHaveAttribute('type', 'button')
  })
  it('la variante por defecto es secundario y sin presionado no hay aria-pressed', () => {
    render(<Boton>Ok</Boton>)
    const b = screen.getByRole('button', { name: 'Ok' })
    expect(b).toHaveClass('ui-boton--secundario')
    expect(b).not.toHaveAttribute('aria-pressed')
  })
  it('presionado define aria-pressed', () => {
    render(<Boton presionado>Filtro</Boton>)
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true')
  })
  it('deshabilitado no dispara onClick', async () => {
    const onClick = vi.fn()
    render(<Boton disabled onClick={onClick}>Pagar</Boton>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })
  it('con "to" se renderiza como enlace con la misma clase', () => {
    render(<MemoryRouter><Boton to="/login" variante="primario">Ingresar</Boton></MemoryRouter>)
    const a = screen.getByRole('link', { name: 'Ingresar' })
    expect(a).toHaveAttribute('href', '/login')
    expect(a).toHaveClass('ui-boton--primario')
  })
})

describe('BotonCircular', () => {
  it('usa la etiqueta como nombre accesible', () => {
    render(<BotonCircular etiqueta="Inicio" icono="inicio" />)
    expect(screen.getByRole('button', { name: 'Inicio' })).toHaveClass('ui-circular')
  })
  it('avisa en desarrollo si falta la etiqueta', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(<BotonCircular icono="inicio" />)
    expect(aviso).toHaveBeenCalledWith(expect.stringContaining('etiqueta'))
    aviso.mockRestore()
  })
})
