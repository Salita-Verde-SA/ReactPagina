import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../hooks/useMensajes', () => ({ useMensajes: vi.fn() }))

import { useMensajes } from '../../hooks/useMensajes'
import { ToastProvider } from '../feedback/Toast'
import HiloMensajes from './HiloMensajes'

const hoy = new Date()
const iso = (h, min) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), h, min).toISOString()
const msg = (id, autorId, texto, h = 10, min = 5) => ({ id, autorId, texto, creado: iso(h, min) })

const conversacion = {
  id: 'c1',
  usuario: { id: 'u2', username: 'bea', nombre: 'Bea', apellido: 'Paz', fotoPerfil: '', estadoActividad: null },
  soloLectura: false,
}

let hook
beforeEach(() => {
  hook = {
    mensajes: [],
    hayMas: false,
    vistoHastaId: null,
    soloLectura: false,
    cargando: false,
    error: null,
    reintentar: vi.fn(),
    cargarAnteriores: vi.fn(),
    enviar: vi.fn().mockResolvedValue({}),
    otroEscribiendo: false,
    avisarEscribiendo: vi.fn(),
    avisarActividad: vi.fn(),
  }
  useMensajes.mockImplementation(() => hook)
})

const renderHilo = (props = {}) =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <HiloMensajes conversacion={conversacion} usuarioId="yo" {...props} />
      </ToastProvider>
    </MemoryRouter>
  )

describe('HiloMensajes', () => {
  it('muestra la cabecera con el nombre y el enlace al perfil', () => {
    renderHilo()
    expect(screen.getByRole('link', { name: /Bea Paz/ })).toHaveAttribute('href', '/perfil/bea')
  })

  it('las burbujas propias y ajenas se distinguen y llevan la hora y el separador de día', () => {
    hook.mensajes = [msg('1', 'u2', 'hola', 10, 5), msg('2', 'yo', 'qué tal', 10, 6)]
    renderHilo()
    expect(screen.getByText('Hoy')).toBeInTheDocument()
    expect(screen.getByText('hola').closest('.chat-burbuja')).toHaveClass('chat-burbuja--ajena')
    expect(screen.getByText('qué tal').closest('.chat-burbuja')).toHaveClass('chat-burbuja--mia')
    expect(screen.getByText('10:05')).toBeInTheDocument()
  })

  it('el HTML y los enlaces se muestran como texto plano', () => {
    hook.mensajes = [msg('1', 'u2', '<script>alert(1)</script> https://x.com')]
    const { container } = renderHilo()
    expect(screen.getByText('<script>alert(1)</script> https://x.com')).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('.chat-burbuja a')).toBeNull()
  })

  it('"Visto" aparece solo bajo mi último mensaje si fue leído', () => {
    hook.mensajes = [msg('1', 'yo', 'a'), msg('2', 'yo', 'b'), msg('3', 'u2', 'c')]
    hook.vistoHastaId = '2'
    renderHilo()
    const visto = screen.getAllByText('Visto')
    expect(visto).toHaveLength(1)
    expect(within(screen.getByText('b').closest('.chat-burbuja')).getByText('Visto')).toBeInTheDocument()
  })

  it('sin lectura no hay "Visto"', () => {
    hook.mensajes = [msg('1', 'yo', 'a')]
    renderHilo()
    expect(screen.queryByText('Visto')).not.toBeInTheDocument()
  })

  it('solo lectura reemplaza el compositor por el aviso', () => {
    hook.soloLectura = true
    hook.mensajes = [msg('1', 'u2', 'hola')]
    renderHilo()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('Solo podés escribirle a tus amigos.')).toBeInTheDocument()
    expect(screen.getByText('hola')).toBeInTheDocument()
  })

  it('el compositor envía por el hook', async () => {
    renderHilo()
    await userEvent.type(screen.getByRole('textbox', { name: 'Escribí un mensaje' }), 'hola{Enter}')
    expect(hook.enviar).toHaveBeenCalledWith('hola')
  })

  it('un error al enviar muestra un aviso', async () => {
    hook.enviar.mockRejectedValue(Object.assign(new Error('x'), { status: 429, message: 'Estás enviando mensajes muy rápido.' }))
    renderHilo()
    await userEvent.type(screen.getByRole('textbox', { name: 'Escribí un mensaje' }), 'hola{Enter}')
    expect(await screen.findByText(/muy rápido/)).toBeInTheDocument()
  })

  it('ofrece cargar mensajes anteriores si hay más', async () => {
    hook.hayMas = true
    hook.mensajes = [msg('1', 'u2', 'hola')]
    renderHilo()
    await userEvent.click(screen.getByRole('button', { name: 'Ver mensajes anteriores' }))
    expect(hook.cargarAnteriores).toHaveBeenCalled()
  })

  it('conversación vacía invita a saludar', () => {
    renderHilo()
    expect(screen.getByText(/Todavía no hay mensajes/)).toBeInTheDocument()
  })

  it('un error de carga muestra el estado y permite reintentar', async () => {
    hook.error = Object.assign(new Error('nope'), { status: 404 })
    renderHilo()
    expect(screen.getByText('Esta conversación no está disponible.')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('en móvil la cabecera trae el enlace para volver a la lista', () => {
    renderHilo({ conVolver: true })
    expect(screen.getByRole('link', { name: 'Volver a mensajes' })).toHaveAttribute('href', '/mensajes')
  })

  it('muestra "escribiendo" anunciado en una región aria-live solo cuando el otro escribe', () => {
    hook.mensajes = [msg('1', 'u2', 'hola')]
    const { rerender } = renderHilo()
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.queryByTestId('escribiendo')).not.toBeInTheDocument()
    hook.otroEscribiendo = true
    rerender(
      <MemoryRouter>
        <ToastProvider>
          <HiloMensajes conversacion={conversacion} usuarioId="yo" />
        </ToastProvider>
      </MemoryRouter>
    )
    expect(screen.getByTestId('escribiendo')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Bea Paz está escribiendo')
  })

  it('el compositor avisa la escritura al hook', async () => {
    renderHilo()
    await userEvent.type(screen.getByRole('textbox', { name: 'Escribí un mensaje' }), 'h')
    expect(hook.avisarEscribiendo).toHaveBeenCalled()
  })
})
