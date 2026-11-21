import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Segmentado from './Segmentado'
import { indiceSiguiente } from '../../utils/segmentado'

describe('indiceSiguiente()', () => {
  it('avanza y retrocede de forma circular', () => {
    expect(indiceSiguiente(2, 3, 'ArrowRight')).toBe(0)
    expect(indiceSiguiente(0, 3, 'ArrowRight')).toBe(1)
    expect(indiceSiguiente(0, 3, 'ArrowLeft')).toBe(2)
    expect(indiceSiguiente(2, 3, 'ArrowLeft')).toBe(1)
  })
  it('Inicio y Fin van a los extremos', () => {
    expect(indiceSiguiente(1, 4, 'Home')).toBe(0)
    expect(indiceSiguiente(1, 4, 'End')).toBe(3)
  })
  it('otra tecla mantiene el índice y un total vacío devuelve 0', () => {
    expect(indiceSiguiente(1, 3, 'a')).toBe(1)
    expect(indiceSiguiente(0, 0, 'ArrowRight')).toBe(0)
  })
})

const OPCIONES = [
  { valor: 'buscar', etiqueta: 'Buscar' },
  { valor: 'seguidores', etiqueta: 'Seguidores' },
  { valor: 'seguidos', etiqueta: 'Seguidos' },
]

describe('Segmentado', () => {
  it('es un tablist con una pestaña por opción y la seleccionada marcada', () => {
    render(<Segmentado etiqueta="Conexiones" opciones={OPCIONES} valor="seguidores" onCambio={() => {}} />)
    expect(screen.getByRole('tablist', { name: 'Conexiones' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(3)
    expect(screen.getByRole('tab', { name: 'Seguidores' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Buscar' })).toHaveAttribute('aria-selected', 'false')
  })
  it('solo la pestaña seleccionada es tabulable', () => {
    render(<Segmentado etiqueta="x" opciones={OPCIONES} valor="seguidores" onCambio={() => {}} />)
    expect(screen.getByRole('tab', { name: 'Seguidores' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'Buscar' })).toHaveAttribute('tabindex', '-1')
  })
  it('clic llama onCambio con el valor', async () => {
    const onCambio = vi.fn()
    render(<Segmentado etiqueta="x" opciones={OPCIONES} valor="buscar" onCambio={onCambio} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Seguidos' }))
    expect(onCambio).toHaveBeenCalledWith('seguidos')
  })
  it('flecha derecha selecciona la siguiente y le da el foco; es circular', async () => {
    const onCambio = vi.fn()
    render(<Segmentado etiqueta="x" opciones={OPCIONES} valor="buscar" onCambio={onCambio} />)
    screen.getByRole('tab', { name: 'Buscar' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onCambio).toHaveBeenLastCalledWith('seguidores')
    expect(screen.getByRole('tab', { name: 'Seguidores' })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(onCambio).toHaveBeenLastCalledWith('seguidos')
  })
  it('Fin y Inicio saltan a los extremos', async () => {
    const onCambio = vi.fn()
    render(<Segmentado etiqueta="x" opciones={OPCIONES} valor="seguidores" onCambio={onCambio} />)
    screen.getByRole('tab', { name: 'Seguidores' }).focus()
    await userEvent.keyboard('{End}')
    expect(onCambio).toHaveBeenLastCalledWith('seguidos')
    await userEvent.keyboard('{Home}')
    expect(onCambio).toHaveBeenLastCalledWith('buscar')
  })
  it('variante con enlaces: cada pestaña es un enlace a su ruta', () => {
    const opciones = OPCIONES.map((o) => ({ ...o, to: `/conexiones/${o.valor}` }))
    render(
      <MemoryRouter>
        <Segmentado etiqueta="x" opciones={opciones} valor="seguidos" />
      </MemoryRouter>
    )
    const tab = screen.getByRole('tab', { name: 'Seguidos' })
    expect(tab.tagName).toBe('A')
    expect(tab).toHaveAttribute('href', '/conexiones/seguidos')
    expect(tab).toHaveAttribute('aria-selected', 'true')
  })
})
