import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

const login = vi.fn()
const showModal = vi.fn()

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login }),
}))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { ModalContext } from '../context/ModalContext'
import IniciarSesion from './IniciarSesion'

function Destino() {
  const { pathname, search } = useLocation()
  return <div data-testid="destino">{pathname + search}</div>
}

function renderLogin(entrada) {
  return render(
    <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
      <MemoryRouter initialEntries={[entrada]}>
        <Routes>
          <Route path="/login" element={<IniciarSesion />} />
          <Route path="*" element={<Destino />} />
        </Routes>
      </MemoryRouter>
    </ModalContext.Provider>
  )
}

async function iniciarSesion() {
  const campos = document.querySelectorAll('input')
  await userEvent.type(campos[0], 'ana')
  await userEvent.type(campos[1], 'secreto')
  await userEvent.click(document.querySelector('form button[type="submit"]'))
}

beforeEach(() => {
  login.mockReset()
  showModal.mockReset()
  login.mockResolvedValue({ exito: true })
})

describe('IniciarSesion: redirect', () => {
  it('sin redirect navega a /', async () => {
    renderLogin('/login')
    await iniciarSesion()
    await waitFor(() => expect(screen.getByTestId('destino')).toHaveTextContent(/^\/$/))
  })

  it('respeta una ruta interna en ?redirect=', async () => {
    renderLogin('/login?redirect=%2Fevento%2Fabc')
    await iniciarSesion()
    await waitFor(() => expect(screen.getByTestId('destino')).toHaveTextContent('/evento/abc'))
  })

  it('ignora redirect externo o protocol-relative', async () => {
    renderLogin('/login?redirect=%2F%2Fevil.com')
    await iniciarSesion()
    await waitFor(() => expect(screen.getByTestId('destino')).toHaveTextContent(/^\/$/))
  })

  it('si el login falla no navega y muestra el error', async () => {
    login.mockResolvedValue({ exito: false, mensaje: 'Credenciales inválidas' })
    renderLogin('/login?redirect=%2Fcarrito')
    await iniciarSesion()
    await waitFor(() => expect(showModal).toHaveBeenCalled())
    expect(screen.queryByTestId('destino')).not.toBeInTheDocument()
  })
})
