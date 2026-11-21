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

  it('tiene un único h1, un único botón primario y enlaces de ayuda', () => {
    renderLogin('/login')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(document.querySelectorAll('form .ui-boton--primario')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Olvidé mi contraseña' })).toHaveAttribute('href', '/recuperar-contrasena')
    expect(screen.getByRole('link', { name: 'Creá una' })).toHaveAttribute('href', '/registro')
  })

  it('el botón principal lleva un chevron decorativo en su ficha y conserva su nombre accesible', () => {
    renderLogin('/login')
    const boton = screen.getByRole('button', { name: 'Iniciar sesión' })
    expect(boton).toHaveClass('ui-boton--salida')
    const disco = boton.querySelector('.ui-boton__disco')
    expect(disco).toHaveAttribute('aria-hidden', 'true')
    expect(disco.querySelector('svg')).not.toBeNull()
    expect(disco.querySelector('path').getAttribute('d')).toBe('m9 6 6 6-6 6')
    expect(boton.querySelector('.ui-salir__caminante')).toBeNull()
  })

  it('campos vacíos: marca ambos con aria-invalid, enlaza el mensaje y no llama a login', async () => {
    renderLogin('/login')
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    for (const campo of [screen.getByLabelText('Usuario'), screen.getByLabelText('Contraseña')]) {
      expect(campo).toHaveAttribute('aria-invalid', 'true')
      expect(document.getElementById(campo.getAttribute('aria-describedby'))).toBeInTheDocument()
    }
    expect(login).not.toHaveBeenCalled()
  })

  it('un solo campo vacío marca solo ese campo', async () => {
    renderLogin('/login')
    await userEvent.type(screen.getByLabelText('Usuario'), 'ana')
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(screen.getByLabelText('Usuario')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('aria-invalid', 'true')
  })

  it('el botón de mostrar contraseña alterna el tipo y expone aria-pressed', async () => {
    renderLogin('/login')
    const boton = screen.getByRole('button', { name: 'Mostrar contraseña' })
    expect(boton).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(boton)
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('mientras inicia sesión el botón queda deshabilitado y ocupado', async () => {
    let resolver
    login.mockReturnValue(new Promise((r) => { resolver = r }))
    renderLogin('/login')
    await userEvent.type(screen.getByLabelText('Usuario'), 'ana')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreto')
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    const boton = await screen.findByRole('button', { name: /Iniciando/ })
    expect(boton).toBeDisabled()
    expect(boton).toHaveAttribute('aria-busy', 'true')
    resolver({ exito: false, mensaje: 'x' })
  })

  it('si el login falla no navega y muestra el error', async () => {
    login.mockResolvedValue({ exito: false, mensaje: 'Credenciales inválidas' })
    renderLogin('/login?redirect=%2Fcarrito')
    await iniciarSesion()
    await waitFor(() => expect(showModal).toHaveBeenCalled())
    expect(screen.queryByTestId('destino')).not.toBeInTheDocument()
  })
})
