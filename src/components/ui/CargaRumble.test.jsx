import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import CargaRumble from './CargaRumble'

describe('CargaRumble', () => {
  it('es un role="status" con "Cargando…" por defecto y la paleta decorativa', () => {
    const { container } = render(<CargaRumble />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', '/img/paletaenverde.png')
    expect(img).toHaveAttribute('alt', '')
  })
  it('usa la etiqueta indicada y la muestra cuando mostrarEtiqueta', () => {
    render(<CargaRumble etiqueta="Calentando la previa…" mostrarEtiqueta />)
    expect(screen.getByRole('status', { name: 'Calentando la previa…' })).toBeInTheDocument()
    expect(screen.getByText('Calentando la previa…')).not.toHaveClass('solo-lectores')
  })
  it('sin mostrarEtiqueta el texto es solo para lectores', () => {
    render(<CargaRumble />)
    expect(screen.getByText('Cargando…')).toHaveClass('solo-lectores')
  })
  it('aplica el tamaño (por defecto md)', () => {
    const { container, rerender } = render(<CargaRumble />)
    expect(container.firstChild).toHaveClass('ui-carga-rumble--md')
    rerender(<CargaRumble tamanio="lg" />)
    expect(container.firstChild).toHaveClass('ui-carga-rumble--lg')
  })
})
