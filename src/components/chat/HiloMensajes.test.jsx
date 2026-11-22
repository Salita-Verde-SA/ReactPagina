import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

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

  describe('cierre de la conversación', () => {
    function Ruta() {
      return <p data-testid="ruta">{useLocation().pathname}</p>
    }
    const renderEn = (props = {}) =>
      render(
        <MemoryRouter initialEntries={['/mensajes/c1']}>
          <ToastProvider>
            <Routes>
              <Route path="*" element={<><HiloMensajes conversacion={conversacion} usuarioId="yo" {...props} /><Ruta /></>} />
            </Routes>
          </ToastProvider>
        </MemoryRouter>
      )

    it('escritorio: botón × "Cerrar conversación" que navega a /mensajes, sin enlace de volver', async () => {
      renderEn()
      expect(screen.queryByRole('link', { name: 'Volver a mensajes' })).not.toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Cerrar conversación' }))
      expect(screen.getByTestId('ruta')).toHaveTextContent(/^\/mensajes$/)
    })

    it('móvil: chevron "Volver a mensajes" a la izquierda y sin botón ×', () => {
      renderEn({ conVolver: true })
      const volver = screen.getByRole('link', { name: 'Volver a mensajes' })
      expect(volver).toHaveAttribute('href', '/mensajes')
      expect(volver).toHaveClass('chat-cierre')
      expect(screen.queryByRole('button', { name: 'Cerrar conversación' })).not.toBeInTheDocument()
      expect(volver.compareDocumentPosition(screen.getByRole('link', { name: /Bea Paz/ })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('escritorio: Escape cierra si el foco no está en el compositor con texto', async () => {
      renderEn()
      await userEvent.keyboard('{Escape}')
      expect(screen.getByTestId('ruta')).toHaveTextContent(/^\/mensajes$/)
    })

    it('escritorio: Escape no cierra mientras se escribe un mensaje, pero sí con el compositor vacío', async () => {
      renderEn()
      const campo = screen.getByRole('textbox', { name: 'Escribí un mensaje' })
      await userEvent.type(campo, 'hola')
      await userEvent.keyboard('{Escape}')
      expect(screen.getByTestId('ruta')).toHaveTextContent('/mensajes/c1')
      await userEvent.clear(campo)
      await userEvent.keyboard('{Escape}')
      expect(screen.getByTestId('ruta')).toHaveTextContent(/^\/mensajes$/)
    })

    it('móvil: Escape no hace nada', async () => {
      renderEn({ conVolver: true })
      await userEvent.keyboard('{Escape}')
      expect(screen.getByTestId('ruta')).toHaveTextContent('/mensajes/c1')
    })
  })
})
