import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import TickVerificado from './TickVerificado'
import NombreUsuario from './NombreUsuario'

describe('TickVerificado', () => {
  it('es una imagen accesible "Cuenta verificada" con tooltip', () => {
    render(<TickVerificado />)
    const tick = screen.getByRole('img', { name: 'Cuenta verificada' })
    expect(tick.querySelector('title')).toHaveTextContent('Cuenta verificada')
  })

  it.each([
    ['sm', '14'],
    ['md', '18'],
    ['lg', '22'],
  ])('tamaño %s = %s px', (tamanio, px) => {
    render(<TickVerificado tamanio={tamanio} />)
    const tick = screen.getByRole('img', { name: 'Cuenta verificada' })
    expect(tick).toHaveAttribute('width', px)
    expect(tick).toHaveAttribute('height', px)
  })

  it('usa un tamaño por defecto válido ante un tamaño desconocido', () => {
    render(<TickVerificado tamanio="xx" />)
    expect(screen.getByRole('img')).toHaveAttribute('width', '14')
  })
})

describe('NombreUsuario', () => {
  it('con verificado true muestra el texto y el tick a su lado', () => {
    render(<NombreUsuario verificado>@ana</NombreUsuario>)
    expect(screen.getByText('@ana')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Cuenta verificada' })).toBeInTheDocument()
  })

  it.each([false, undefined, null, 'true', 1])('con verificado=%s no muestra tick', (valor) => {
    render(<NombreUsuario verificado={valor}>@ana</NombreUsuario>)
    expect(screen.queryByRole('img', { name: 'Cuenta verificada' })).not.toBeInTheDocument()
    expect(screen.getByText('@ana')).toBeInTheDocument()
  })
})
