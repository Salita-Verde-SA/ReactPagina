import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/lugaresService', () => ({
  relacionLugar: vi.fn(),
  seguirLugar: vi.fn(),
  dejarDeSeguirLugar: vi.fn(),
}))

import { relacionLugar, seguirLugar, dejarDeSeguirLugar } from '../../services/lugaresService'
import { ToastProvider } from '../feedback/Toast'
import SeguirLugar from './SeguirLugar'

function renderBoton(props) {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <SeguirLugar lugarId="l1" autenticado seguidoresIniciales={7} {...props} />
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  ;[relacionLugar, seguirLugar, dejarDeSeguirLugar].forEach((fn) => fn.mockReset())
  relacionLugar.mockResolvedValue({ siguiendo: false, seguidores: 7 })
})

describe('SeguirLugar', () => {
  it('muestra el contador público y "Seguir" sin presionar', async () => {
    renderBoton()
    const boton = await screen.findByRole('button', { name: 'Seguir' })
    expect(boton).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('7 seguidores')).toBeInTheDocument()
  })

  it('con singular y sin seguidores', async () => {
    relacionLugar.mockResolvedValue({ siguiendo: false, seguidores: 1 })
    renderBoton({ seguidoresIniciales: 1 })
    expect(await screen.findByText('1 seguidor')).toBeInTheDocument()
  })

  it('seguir pasa a "Siguiendo" al instante y suma uno al contador', async () => {
    seguirLugar.mockReturnValue(new Promise(() => {}))
    renderBoton()
    await userEvent.click(await screen.findByRole('button', { name: 'Seguir' }))
    expect(screen.getByRole('button', { name: 'Siguiendo' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('8 seguidores')).toBeInTheDocument()
    expect(seguirLugar).toHaveBeenCalledWith('l1')
  })

  it('si ya lo seguía muestra "Siguiendo" y al tocar deja de seguir', async () => {
    relacionLugar.mockResolvedValue({ siguiendo: true, seguidores: 7 })
    dejarDeSeguirLugar.mockResolvedValue({ siguiendo: false, seguidores: 6 })
    renderBoton()
    await userEvent.click(await screen.findByRole('button', { name: 'Siguiendo' }))
    expect(await screen.findByRole('button', { name: 'Seguir' })).toBeInTheDocument()
    expect(dejarDeSeguirLugar).toHaveBeenCalledWith('l1')
    await waitFor(() => expect(screen.getByText('6 seguidores')).toBeInTheDocument())
  })

  it('si el servidor falla revierte y avisa con un Toast de error', async () => {
    seguirLugar.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    renderBoton()
    await userEvent.click(await screen.findByRole('button', { name: 'Seguir' }))
    expect(await screen.findByText('No pudimos seguir el lugar. Probá de nuevo.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seguir' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('7 seguidores')).toBeInTheDocument()
  })

  it('sin sesión es un enlace al login que vuelve al lugar y no consulta nada', () => {
    renderBoton({ autenticado: false })
    const enlace = screen.getByRole('link', { name: 'Seguir' })
    expect(enlace).toHaveAttribute('href', '/login?redirect=%2Flugar%2Fl1')
    expect(relacionLugar).not.toHaveBeenCalled()
    expect(screen.getByText('7 seguidores')).toBeInTheDocument()
  })
})
