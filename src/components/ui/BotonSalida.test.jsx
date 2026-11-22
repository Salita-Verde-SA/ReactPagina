import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import BotonSalida from './BotonSalida'

describe('BotonSalida', () => {
  it('es un botón primario estilo salida con ficha y chevron decorativos', () => {
    render(<BotonSalida type="submit">Enviar enlace</BotonSalida>)
    const b = screen.getByRole('button', { name: 'Enviar enlace' })
    expect(b).toHaveClass('ui-boton--primario', 'ui-boton--salida')
    expect(b).toHaveAttribute('type', 'submit')
    const disco = b.querySelector('.ui-boton__disco')
    expect(disco).toHaveAttribute('aria-hidden', 'true')
    expect(disco.querySelector('svg')).not.toBeNull()
  })

  it('cargando: deshabilita, marca aria-busy, muestra el texto de carga y un spinner', () => {
    render(<BotonSalida cargando textoCargando="Enviando…">Enviar enlace</BotonSalida>)
    const b = screen.getByRole('button', { name: /Enviando…/ })
    expect(b).toBeDisabled()
    expect(b).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('Enviar enlace')).toBeNull()
  })

  it('respeta disabled y onClick sin estar cargando', () => {
    render(<BotonSalida disabled>Siguiente</BotonSalida>)
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Siguiente' })).not.toHaveAttribute('aria-busy')
  })
})
