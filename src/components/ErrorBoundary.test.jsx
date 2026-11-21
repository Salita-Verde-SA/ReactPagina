import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ErrorBoundary from './ErrorBoundary'
import { TEXTOS } from '../utils/textos'

function Roto() {
  throw new Error('boom')
}

afterEach(() => vi.restoreAllMocks())

describe('ErrorBoundary', () => {
  it('sin errores muestra los hijos', () => {
    render(<ErrorBoundary><p>Todo bien</p></ErrorBoundary>)
    expect(screen.getByText('Todo bien')).toBeInTheDocument()
  })

  it('ante un error de render muestra el fallback con el texto y la acción de recargar', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ErrorBoundary><Roto /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toHaveTextContent(TEXTOS.errorInesperado.texto)
    expect(screen.getByRole('button', { name: TEXTOS.errorInesperado.accion })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })

  it('Recargar vuelve a cargar la página', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const recargar = vi.fn()
    render(<ErrorBoundary alRecargar={recargar}><Roto /></ErrorBoundary>)
    await userEvent.click(screen.getByRole('button', { name: 'Recargar' }))
    expect(recargar).toHaveBeenCalledTimes(1)
  })

  it('registra el error en consola para diagnóstico', () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ErrorBoundary><Roto /></ErrorBoundary>)
    expect(consola).toHaveBeenCalled()
  })
})
