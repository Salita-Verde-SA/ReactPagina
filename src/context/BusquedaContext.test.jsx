import { describe, it, expect } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { BusquedaProvider, useBusqueda } from './BusquedaContext'

let api
function Lector() {
  api = useBusqueda()
  return <output>{String(api.buscando)}</output>
}

describe('BusquedaContext', () => {
  it('buscando empieza en false y setBuscando lo cambia', () => {
    render(
      <BusquedaProvider>
        <Lector />
      </BusquedaProvider>
    )
    expect(screen.getByRole('status')).toHaveTextContent('false')
    act(() => api.setBuscando(true))
    expect(screen.getByRole('status')).toHaveTextContent('true')
  })

  it('sin proveedor devuelve valores inertes (los componentes siguen funcionando)', () => {
    render(<Lector />)
    expect(screen.getByRole('status')).toHaveTextContent('false')
    expect(() => api.setBuscando(true)).not.toThrow()
  })
})
