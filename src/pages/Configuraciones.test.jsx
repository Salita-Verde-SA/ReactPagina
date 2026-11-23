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

  it('tiene un único h1 y un grupo por sección con subtítulo', () => {
    renderPagina()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    for (const nombre of ['Cuenta', 'Preferencias', 'Pagos y compras', 'Seguridad']) {
      expect(screen.getByRole('heading', { level: 2, name: nombre })).toBeInTheDocument()
    }
  })

  it('cada opción es un único enlace hacia su ruta, incluidas las de próximamente', () => {
    renderPagina()
    const rutas = {
      'Editar información personal': '/editar-perfil',
      Localidades: '/localidades',
      Notificaciones: '/notificaciones-config',
      'Idioma y región': '/idioma-region',
      'Historial de compras': '/historial-compras',
      'Formas de pago': '/editar-formas-pago',
      'Verificación en dos pasos': '/autenticacion-dos-factores',
      'Dispositivos conectados': '/dispositivos-conectados',
      'Cambiar contraseña': '/cambiar-contrasena',
      'Política de privacidad': '/politica-privacidad',
      Privacidad: '/configuracion/privacidad',
      Personalización: '/configuracion/personalizacion',
    }
    for (const [nombre, ruta] of Object.entries(rutas)) {
      const enlaces = screen.getAllByRole('link', { name: new RegExp(nombre) })
      expect(enlaces, nombre).toHaveLength(1)
      expect(enlaces[0]).toHaveAttribute('href', ruta)
    }
  })

  it('"Dar de baja mi cuenta" es un botón peligro fuera de los grupos de filas', () => {
    const { container } = renderPagina()
    const baja = screen.getByRole('link', { name: /Dar de baja mi cuenta/ })
    expect(baja).toHaveClass('ui-boton--peligro')
    expect(container.querySelectorAll('.ui-fila-accion')).toHaveLength(13)
    expect(baja.closest('.ui-fila-accion')).toBeNull()
  })
})
