import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../../services/chatService', () => ({ chatService: { iniciar: vi.fn() } }))

import { chatService } from '../../services/chatService'
import { ToastProvider } from '../feedback/Toast'
import BotonMensaje from './BotonMensaje'

const renderBoton = () =>
  render(
    <MemoryRouter initialEntries={['/perfil/ana']}>
      <ToastProvider>
        <Routes>
          <Route path="/perfil/ana" element={<BotonMensaje usuarioId="u2" nombre="Ana" />} />
          <Route path="/mensajes/:id" element={<p>hilo abierto</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  )

beforeEach(() => {
  chatService.iniciar.mockReset()
})

describe('BotonMensaje', () => {
  it('abre (o crea) la conversación y navega al hilo', async () => {
    chatService.iniciar.mockResolvedValue({ id: 'c9' })
    renderBoton()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar mensaje a Ana' }))
    expect(chatService.iniciar).toHaveBeenCalledWith('u2')
    expect(await screen.findByText('hilo abierto')).toBeInTheDocument()
  })

  it('si falla avisa y se queda en la página', async () => {
    chatService.iniciar.mockRejectedValue(Object.assign(new Error('Solo podés escribirle a tus amigos.'), { status: 403 }))
    renderBoton()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar mensaje a Ana' }))
    expect(await screen.findByText('Solo podés escribirle a tus amigos.')).toBeInTheDocument()
    expect(screen.queryByText('hilo abierto')).not.toBeInTheDocument()
  })

  it('ignora un segundo clic mientras crea', async () => {
    chatService.iniciar.mockImplementation(() => new Promise(() => {}))
    renderBoton()
    const boton = screen.getByRole('button', { name: 'Enviar mensaje a Ana' })
    await userEvent.click(boton)
    await userEvent.click(boton)
    expect(chatService.iniciar).toHaveBeenCalledTimes(1)
  })
})
