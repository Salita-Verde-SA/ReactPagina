import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Configuraciones from './Configuraciones'

describe('Configuraciones', () => {
  const renderPagina = () =>
    render(
      <MemoryRouter>
        <Configuraciones />
      </MemoryRouter>
    )

  it('ofrece "Dar de baja mi cuenta" y no "Eliminar cuenta"', () => {
    renderPagina()
    expect(screen.getByRole('link', { name: /Dar de baja mi cuenta/ })).toHaveAttribute('href', '/eliminar-cuenta')
    expect(screen.queryByText(/Eliminar cuenta/)).not.toBeInTheDocument()
  })

  it('conserva los enlaces habilitados de cuenta, pagos y seguridad', () => {
    renderPagina()
    expect(screen.getByRole('link', { name: /Editar información personal/ })).toHaveAttribute('href', '/editar-perfil')
    expect(screen.getByRole('link', { name: /Historial de compras/ })).toHaveAttribute('href', '/historial-compras')
    expect(screen.getByRole('link', { name: /Cambiar contraseña/ })).toHaveAttribute('href', '/cambiar-contrasena')
  })
})
