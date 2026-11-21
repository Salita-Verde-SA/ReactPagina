import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CampoContrasena from './CampoContrasena'

describe('CampoContrasena', () => {
  it('empieza oculta y el botón dice "Mostrar contraseña" con aria-pressed="false"', () => {
    render(<CampoContrasena etiqueta="Contraseña" />)
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password')
    const boton = screen.getByRole('button', { name: 'Mostrar contraseña' })
    expect(boton).toHaveAttribute('aria-pressed', 'false')
  })
  it('al pulsarlo muestra el texto y cambia la etiqueta a "Ocultar contraseña"', async () => {
    render(<CampoContrasena etiqueta="Contraseña" />)
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'text')
    const boton = screen.getByRole('button', { name: 'Ocultar contraseña' })
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(boton)
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password')
  })
  it('el botón no envía el formulario y su ícono es decorativo', () => {
    const { container } = render(<CampoContrasena etiqueta="Contraseña" />)
    const boton = screen.getByRole('button')
    expect(boton).toHaveAttribute('type', 'button')
    expect(container.querySelector('button svg')).toHaveAttribute('aria-hidden', 'true')
  })
  it('un error deja el input con aria-invalid y aria-describedby al mensaje', () => {
    render(<CampoContrasena etiqueta="Contraseña" error="Mínimo 8 caracteres" />)
    const input = screen.getByLabelText('Contraseña')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById(input.getAttribute('aria-describedby'))).toHaveTextContent('Mínimo 8 caracteres')
  })
  it('reenvía props al input (value, onChange, autoComplete)', () => {
    render(<CampoContrasena etiqueta="Clave" defaultValue="abc" autoComplete="new-password" />)
    const input = screen.getByLabelText('Clave')
    expect(input).toHaveValue('abc')
    expect(input).toHaveAttribute('autocomplete', 'new-password')
  })
})
