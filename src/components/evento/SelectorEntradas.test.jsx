import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SelectorEntradas from './SelectorEntradas'

const OPCIONES = [
  { nombre: 'General', precio: 9000 },
  { nombre: 'VIP', precio: 18500 },
]

const montar = (props = {}) => {
  const onCambiar = props.onCambiar ?? vi.fn()
  render(<SelectorEntradas opciones={OPCIONES} gratis={false} cantidades={{}} onCambiar={onCambiar} {...props} />)
  return onCambiar
}

describe('SelectorEntradas (talones)', () => {
  it('cada tipo es un talón con nombre y precio; en 0 muestra "Sumar" y no está elegido', () => {
    montar()
    const general = screen.getByRole('group', { name: 'General' })
    expect(within(general).getByText('$9.000')).toBeInTheDocument()
    expect(within(general).getByRole('button', { name: 'Sumar una General' })).toHaveTextContent('Sumar')
    expect(general).not.toHaveAttribute('data-elegido')
    expect(screen.queryByRole('button', { name: /Quitar/ })).toBeNull()
  })

  it('tocar "Sumar" pide 1 de ese tipo', async () => {
    const onCambiar = montar()
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una VIP' }))
    expect(onCambiar).toHaveBeenCalledWith('VIP', 1)
  })

  it('con cantidad > 0 el talón queda elegido, muestra contador y el subtotal "n × $precio"', () => {
    montar({ cantidades: { General: 2 } })
    const general = screen.getByRole('group', { name: 'General' })
    expect(general).toHaveAttribute('data-elegido')
    expect(within(general).getByRole('status')).toHaveTextContent('2') // output con aria-live
    expect(within(general).getByText('2 × $9.000')).toBeInTheDocument()
    expect(within(general).getByRole('button', { name: 'Quitar una General' })).toBeEnabled()
    expect(within(general).getByRole('button', { name: 'Sumar una General' })).toBeEnabled()
    // el otro tipo sigue sin elegir
    expect(screen.getByRole('group', { name: 'VIP' })).not.toHaveAttribute('data-elegido')
  })

  it('el contador sube y baja de a uno por tipo', async () => {
    const onCambiar = montar({ cantidades: { General: 2, VIP: 1 } })
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una General' }))
    expect(onCambiar).toHaveBeenLastCalledWith('General', 3)
    await userEvent.click(screen.getByRole('button', { name: 'Quitar una VIP' }))
    expect(onCambiar).toHaveBeenLastCalledWith('VIP', 0)
  })

  it('el máximo es 10 por tipo: "Sumar" queda deshabilitado', () => {
    montar({ cantidades: { General: 10 } })
    expect(screen.getByRole('button', { name: 'Sumar una General' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Quitar una General' })).toBeEnabled()
  })

  it('volver a 0 deja el talón sin elegir y de nuevo con "Sumar"', () => {
    const { rerender } = render(<SelectorEntradas opciones={OPCIONES} gratis={false} cantidades={{ General: 1 }} onCambiar={vi.fn()} />)
    rerender(<SelectorEntradas opciones={OPCIONES} gratis={false} cantidades={{ General: 0 }} onCambiar={vi.fn()} />)
    const general = screen.getByRole('group', { name: 'General' })
    expect(general).not.toHaveAttribute('data-elegido')
    expect(within(general).getByRole('button', { name: 'Sumar una General' })).toHaveTextContent('Sumar')
  })

  it('evento gratis: "Gratis" en vez de precios y sin subtotal', () => {
    render(<SelectorEntradas opciones={[{ nombre: 'General', precio: 0 }]} gratis cantidades={{ General: 2 }} onCambiar={vi.fn()} />)
    expect(screen.getByText('Gratis')).toBeInTheDocument()
    expect(screen.queryByText(/\$/)).toBeNull()
    expect(screen.queryByText(/×/)).toBeNull()
  })

  it('un nombre largo no se pierde (es texto del talón)', () => {
    render(
      <SelectorEntradas
        opciones={[{ nombre: 'VIP con barra libre y guardarropa', precio: 18500 }]}
        gratis={false}
        cantidades={{}}
        onCambiar={vi.fn()}
      />
    )
    expect(screen.getByRole('group', { name: 'VIP con barra libre y guardarropa' })).toBeInTheDocument()
  })
})
