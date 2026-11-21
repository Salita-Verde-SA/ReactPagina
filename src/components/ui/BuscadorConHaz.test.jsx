import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { BusquedaProvider, useBusqueda } from '../../context/BusquedaContext'

vi.mock('border-beam', () => ({
  BorderBeam: ({ children, active, size, theme, colorVariant, strength }) => (
    <div data-testid="haz" data-active={String(active)} data-size={size} data-theme={theme} data-color={colorVariant} data-strength={strength}>
      {children}
    </div>
  ),
}))

let reducido = false
vi.mock('../../hooks/usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: () => reducido }))

import BuscadorConHaz from './BuscadorConHaz'

let publicar
function Publicador() {
  publicar = useBusqueda().setBuscando
  return null
}

function renderBuscador() {
  return render(
    <BusquedaProvider>
      <Publicador />
      <BuscadorConHaz onEnviar={() => {}} />
    </BusquedaProvider>
  )
}

const haz = () => screen.getByTestId('haz')

beforeEach(() => {
  vi.useFakeTimers()
  reducido = false
  document.body.classList.remove('claro')
})
afterEach(() => {
  vi.useRealTimers()
  document.body.classList.remove('claro')
})

describe('BuscadorConHaz', () => {
  it('sin búsqueda: haz inactivo, tipo line y el form es el primer hijo', () => {
    renderBuscador()
    expect(haz()).toHaveAttribute('data-active', 'false')
    expect(haz()).toHaveAttribute('data-size', 'line')
    expect(haz().firstElementChild.tagName).toBe('FORM')
  })

  it('buscando menos de 2 s: sigue inactivo', () => {
    renderBuscador()
    act(() => publicar(true))
    act(() => vi.advanceTimersByTime(1500))
    expect(haz()).toHaveAttribute('data-active', 'false')
    expect(screen.queryByText('Buscando…')).not.toBeInTheDocument()
  })

  it('buscando 2 s o más: activo, aria-busy y "Buscando…" en una región aria-live', () => {
    renderBuscador()
    act(() => publicar(true))
    act(() => vi.advanceTimersByTime(2100))
    expect(haz()).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('search')).toHaveAttribute('aria-busy', 'true')
    const aviso = screen.getByText('Buscando…')
    expect(aviso.closest('[aria-live]')).not.toBeNull()
  })

  it('al llegar los resultados vuelve a inactivo y quita el aviso', () => {
    renderBuscador()
    act(() => publicar(true))
    act(() => vi.advanceTimersByTime(2100))
    act(() => publicar(false))
    expect(haz()).toHaveAttribute('data-active', 'false')
    expect(screen.getByRole('search')).not.toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('Buscando…')).not.toBeInTheDocument()
  })

  it('con movimiento reducido nunca se activa', () => {
    reducido = true
    renderBuscador()
    act(() => publicar(true))
    act(() => vi.advanceTimersByTime(5000))
    expect(haz()).toHaveAttribute('data-active', 'false')
  })

  it('el tema del haz sigue a la clase claro del body, no al sistema', async () => {
    renderBuscador()
    expect(haz()).toHaveAttribute('data-theme', 'dark')
    document.body.classList.add('claro')
    vi.useRealTimers()
    await vi.waitFor(() => expect(haz()).toHaveAttribute('data-theme', 'light'))
  })

  it('usa la paleta colorful con strength 0.8', () => {
    renderBuscador()
    expect(haz()).toHaveAttribute('data-color', 'colorful')
    expect(haz()).toHaveAttribute('data-strength', '0.8')
  })
})
