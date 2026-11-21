import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('metal-fx', () => ({ MetalBadge: ({ children }) => <span data-testid="metal">{children}</span> }))

let reducido = false
let sistemaClaro = false
vi.mock('../../hooks/usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: () => reducido }))
vi.mock('../../hooks/useSistemaClaro', () => ({ useSistemaClaro: () => sistemaClaro }))

import InsigniaVerificado from './InsigniaVerificado'

beforeEach(() => {
  reducido = false
  sistemaClaro = false
  document.body.classList.remove('claro')
})
afterEach(() => document.body.classList.remove('claro'))

describe('InsigniaVerificado', () => {
  it('oscuro + movimiento normal: usa MetalBadge', () => {
    render(<InsigniaVerificado />)
    expect(screen.getByTestId('metal')).toBeInTheDocument()
    expect(screen.getByText('Lugar verificado')).toBeInTheDocument()
  })

  it('movimiento reducido: insignia estática, sin metal', () => {
    reducido = true
    render(<InsigniaVerificado />)
    expect(screen.queryByTestId('metal')).not.toBeInTheDocument()
    expect(screen.getByText('Lugar verificado')).toHaveClass('ui-insignia--verificado')
  })

  it('tema claro: insignia estática, sin metal', () => {
    document.body.classList.add('claro')
    render(<InsigniaVerificado />)
    expect(screen.queryByTestId('metal')).not.toBeInTheDocument()
    expect(screen.getByText('Lugar verificado')).toHaveClass('ui-insignia--verificado')
  })

  it('app oscura pero sistema en modo claro: MetalBadge tomaría el ajuste claro, así que se usa la estática', () => {
    sistemaClaro = true
    render(<InsigniaVerificado />)
    expect(screen.queryByTestId('metal')).not.toBeInTheDocument()
    expect(screen.getByText('Lugar verificado')).toHaveClass('ui-insignia--verificado')
  })
})
