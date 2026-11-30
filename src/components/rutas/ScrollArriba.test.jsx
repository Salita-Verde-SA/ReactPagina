import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Link, Routes, Route, useNavigate } from 'react-router-dom'
import ScrollArriba from './ScrollArriba'

function Volver() {
  const navigate = useNavigate()
  return <button type="button" onClick={() => navigate(-1)}>Atrás</button>
}

const montar = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <ScrollArriba />
      <Link to="/mensajes">Chats</Link>
      <Link to="/?tipoLugar=BAR">Bares</Link>
      <Volver />
      <Routes>
        <Route path="*" element={null} />
      </Routes>
    </MemoryRouter>
  )

describe('ScrollArriba', () => {
  beforeEach(() => { window.scrollTo = vi.fn() })

  it('al navegar a otra pantalla vuelve arriba de todo', async () => {
    montar()
    window.scrollTo.mockClear()
    await userEvent.click(screen.getByRole('link', { name: 'Chats' }))
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('cambiar solo los filtros de la URL (misma pantalla) no mueve el scroll', async () => {
    montar()
    window.scrollTo.mockClear()
    await userEvent.click(screen.getByRole('link', { name: 'Bares' }))
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('volver atrás no fuerza el scroll arriba (respeta dónde estabas)', async () => {
    montar()
    await userEvent.click(screen.getByRole('link', { name: 'Chats' }))
    window.scrollTo.mockClear()
    await userEvent.click(screen.getByRole('button', { name: 'Atrás' }))
    expect(window.scrollTo).not.toHaveBeenCalled()
  })
})
