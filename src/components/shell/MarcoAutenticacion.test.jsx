import { describe, it, expect, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom'
import MarcoAutenticacion from './MarcoAutenticacion'

const anchoOriginal = window.innerWidth
const fijarAncho = (ancho) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: ancho })

function App() {
  return (
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route element={<MarcoAutenticacion />}>
          <Route path="/login" element={<Link to="/registro">Creá una</Link>} />
          <Route path="/registro" element={<p>Registro</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('MarcoAutenticacion', () => {
  afterEach(() => fijarAncho(anchoOriginal))

  it('el reproductor de Spotify vive en el marco y sigue montado al pasar del login al registro', async () => {
    fijarAncho(1280)
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: /música/i }))
    const iframe = document.querySelector('iframe[title="Reproductor de Spotify"]')
    expect(iframe).not.toBeNull()
    await userEvent.click(screen.getByRole('link', { name: 'Creá una' }))
    expect(screen.getByText('Registro')).toBeInTheDocument()
    expect(document.querySelector('iframe[title="Reproductor de Spotify"]')).toBe(iframe)
  })

  it('debajo de la marca "Rumble" de la esquina va el lema chiquito', () => {
    render(<App />)
    const marca = screen.getByRole('link', { name: 'Rumble, inicio' })
    const lema = screen.getByText('¿Qué hacemos hoy?')
    expect(lema).toHaveClass('ui-marco-auth__lema')
    expect(lema.parentElement).toBe(marca.parentElement)
    expect(Boolean(marca.compareDocumentPosition(lema) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
  })
})
