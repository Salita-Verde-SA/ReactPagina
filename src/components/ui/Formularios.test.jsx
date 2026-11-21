import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Buscador from './Buscador'
import Campo from './Campo'
import Switch from './Switch'
import Cantidad from './Cantidad'
import { limitar } from '../../utils/limitar'

describe('Buscador', () => {
  it('es un form de búsqueda con input etiquetado', () => {
    render(<Buscador etiqueta="Buscar eventos" />)
    expect(screen.getByRole('search')).toBeInTheDocument()
    expect(screen.getByLabelText('Buscar eventos')).toHaveAttribute('type', 'search')
  })
  it('envía el texto recortado con Enter y no envía vacío', async () => {
    const onEnviar = vi.fn()
    render(<Buscador onEnviar={onEnviar} />)
    const campo = screen.getByRole('searchbox')
    await userEvent.type(campo, '   ')
    await userEvent.keyboard('{Enter}')
    expect(onEnviar).not.toHaveBeenCalled()
    await userEvent.type(campo, '  techno  {Enter}')
    expect(onEnviar).toHaveBeenCalledWith('techno')
  })
  it('modo controlado: refleja valor y notifica cambios', async () => {
    const onCambio = vi.fn()
    render(<Buscador valor="rock" onCambio={onCambio} />)
    const campo = screen.getByRole('searchbox')
    expect(campo).toHaveValue('rock')
    await userEvent.type(campo, 'x')
    expect(onCambio).toHaveBeenCalledWith('rockx')
  })
})

describe('Campo', () => {
  it('asocia label e input', () => {
    render(<Campo etiqueta="Correo" type="email" />)
    expect(screen.getByLabelText('Correo')).toHaveAttribute('type', 'email')
  })
  it('con error marca aria-invalid y lo describe', () => {
    render(<Campo etiqueta="Correo" error="Formato inválido" />)
    const input = screen.getByLabelText('Correo')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Formato inválido')
  })
  it('sin error no marca aria-invalid', () => {
    render(<Campo etiqueta="Correo" />)
    expect(screen.getByLabelText('Correo')).not.toHaveAttribute('aria-invalid')
  })
  it('soporta select', () => {
    render(<Campo etiqueta="Tipo" as="select"><option value="a">A</option></Campo>)
    expect(screen.getByRole('combobox', { name: 'Tipo' })).toBeInTheDocument()
  })
})

describe('Switch', () => {
  it('es role=switch con aria-checked y conmuta con clic, Espacio y Enter', async () => {
    const onCambio = vi.fn()
    render(<Switch marcado={false} onCambio={onCambio} etiqueta="Tema oscuro" />)
    const s = screen.getByRole('switch', { name: 'Tema oscuro' })
    expect(s).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(s)
    s.focus()
    await userEvent.keyboard(' ')
    await userEvent.keyboard('{Enter}')
    expect(onCambio).toHaveBeenCalledTimes(3)
    expect(onCambio).toHaveBeenCalledWith(true)
  })
  it('marcado refleja aria-checked true y propone apagar', async () => {
    const onCambio = vi.fn()
    render(<Switch marcado onCambio={onCambio} etiqueta="X" />)
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(screen.getByRole('switch'))
    expect(onCambio).toHaveBeenCalledWith(false)
  })
})

describe('limitar', () => {
  it('acota a [min, max]', () => {
    expect(limitar(5, 0, 10)).toBe(5)
    expect(limitar(-3, 0, 10)).toBe(0)
    expect(limitar(14, 0, 10)).toBe(10)
  })
  it('valores no numéricos caen al mínimo', () => {
    expect(limitar(Number.NaN, 1, 4)).toBe(1)
    expect(limitar('3', 1, 4)).toBe(3)
  })
})

describe('Cantidad', () => {
  it('suma y resta con botones etiquetados y anuncia el valor', async () => {
    const onCambio = vi.fn()
    render(<Cantidad valor={2} min={0} max={5} onCambio={onCambio} etiqueta="entradas" />)
    await userEvent.click(screen.getByRole('button', { name: /aumentar/i }))
    expect(onCambio).toHaveBeenLastCalledWith(3)
    await userEvent.click(screen.getByRole('button', { name: /disminuir/i }))
    expect(onCambio).toHaveBeenLastCalledWith(1)
    expect(screen.getByText('2')).toHaveAttribute('aria-live', 'polite')
  })
  it('deshabilita los botones en los límites', () => {
    const { rerender } = render(<Cantidad valor={0} min={0} max={3} onCambio={() => {}} />)
    expect(screen.getByRole('button', { name: /disminuir/i })).toBeDisabled()
    rerender(<Cantidad valor={3} min={0} max={3} onCambio={() => {}} />)
    expect(screen.getByRole('button', { name: /aumentar/i })).toBeDisabled()
  })

  describe('Campo con ícono', () => {
    it('pone el ícono decorativo a la izquierda y marca el campo; sin ícono no hay envoltorio', () => {
      const { container, rerender } = render(<Campo etiqueta="Usuario" icono="usuario" />)
      expect(screen.getByLabelText('Usuario')).toHaveClass('ui-campo--con-icono')
      expect(container.querySelector('.ui-campo-envoltorio__icono')).not.toBeNull()
      rerender(<Campo etiqueta="Usuario" />)
      expect(container.querySelector('.ui-campo-envoltorio')).toBeNull()
    })
  })
})
