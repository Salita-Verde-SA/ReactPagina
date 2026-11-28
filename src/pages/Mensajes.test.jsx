import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../hooks/useConversaciones', () => ({ useConversaciones: vi.fn() }))
vi.mock('../services/chatService', () => ({ chatService: { obtener: vi.fn(), escribiendoLista: vi.fn() } }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ usuario: { id: 'yo' } }) }))
vi.mock('../components/chat/HiloMensajes', () => ({
  default: ({ conversacion, conVolver }) => (
    <div data-testid="hilo">
      hilo {conversacion.id}
      {conVolver ? ' con-volver' : ''}
      <Link to="/mensajes">Cerrar</Link>
    </div>
  ),
}))

import { useConversaciones } from '../hooks/useConversaciones'
import { chatService } from '../services/chatService'
import Mensajes from './Mensajes'

const conv = (id) => ({
  id,
  usuario: { id: `u-${id}`, username: `u${id}`, nombre: `Nombre${id}`, apellido: '', fotoPerfil: '', estadoActividad: null },
  ultimoMensaje: { autorId: 'x', texto: 'hola', creado: '2026-11-22T12:00:00Z' },
  actualizada: '2026-11-22T12:00:00Z',
  noLeidos: 0,
  soloLectura: false,
})

function ancho(px) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: px })
}

const renderPagina = (ruta) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/mensajes" element={<Mensajes />} />
        <Route path="/mensajes/:id" element={<Mensajes />} />
      </Routes>
    </MemoryRouter>
  )

const original = window.innerWidth
beforeEach(() => {
  useConversaciones.mockReturnValue({ conversaciones: [conv('c1'), conv('c2')], cargando: false, error: null, reintentar: vi.fn() })
  chatService.obtener.mockReset().mockImplementation(async (id) => conv(id))
  chatService.escribiendoLista.mockReset().mockResolvedValue({ conversaciones: [] })
})
afterEach(() => {
  ancho(original)
})

describe('Mensajes', () => {
  it('escritorio: lista a la izquierda y un marcador a la derecha sin conversación elegida', () => {
    ancho(1280)
    renderPagina('/mensajes')
    expect(screen.getByRole('heading', { level: 1, name: 'Mensajes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Nombrec1/ })).toBeInTheDocument()
    expect(screen.getByText('Elegí una conversación para ver los mensajes.')).toBeInTheDocument()
    expect(screen.queryByTestId('hilo')).not.toBeInTheDocument()
  })

  it('escritorio con id: lista y hilo juntos', async () => {
    ancho(1280)
    renderPagina('/mensajes/c2')
    expect(await screen.findByTestId('hilo')).toHaveTextContent('hilo c2')
    expect(screen.getByRole('link', { name: /Nombrec1/ })).toBeInTheDocument()
    expect(screen.getByTestId('hilo')).not.toHaveTextContent('con-volver')
  })

  it('móvil sin id: solo la lista', () => {
    ancho(390)
    renderPagina('/mensajes')
    expect(screen.getByRole('link', { name: /Nombrec1/ })).toBeInTheDocument()
    expect(screen.queryByText('Elegí una conversación para ver los mensajes.')).not.toBeInTheDocument()
  })

  it('móvil con id: solo el hilo, con volver y sin la lista', async () => {
    ancho(390)
    renderPagina('/mensajes/c1')
    expect(await screen.findByTestId('hilo')).toHaveTextContent('hilo c1 con-volver')
    expect(screen.queryByRole('link', { name: /Nombrec2/ })).not.toBeInTheDocument()
  })

  it('sin conversaciones muestra el estado vacío', () => {
    ancho(390)
    useConversaciones.mockReturnValue({ conversaciones: [], cargando: false, error: null, reintentar: vi.fn() })
    renderPagina('/mensajes')
    expect(screen.getByText('Todavía no tenés conversaciones. Escribile a un amigo desde su perfil.')).toBeInTheDocument()
  })

  it('un error al cargar la lista permite reintentar', () => {
    ancho(390)
    const reintentar = vi.fn()
    useConversaciones.mockReturnValue({ conversaciones: [], cargando: false, error: new Error('x'), reintentar })
    renderPagina('/mensajes')
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('una conversación inexistente o no disponible muestra el aviso y el camino de vuelta', async () => {
    ancho(390)
    chatService.obtener.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }))
    renderPagina('/mensajes/zzz')
    expect(await screen.findByText('Esta conversación no está disponible.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a mensajes' })).toHaveAttribute('href', '/mensajes')
  })

  it('cargando muestra esqueleto accesible', () => {
    ancho(390)
    useConversaciones.mockReturnValue({ conversaciones: [], cargando: true, error: null, reintentar: vi.fn() })
    renderPagina('/mensajes')
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('al cerrar la conversación el foco vuelve a su fila en la lista', async () => {
    ancho(1280)
    renderPagina('/mensajes/c1')
    await screen.findByTestId('hilo')
    await userEvent.click(screen.getByRole('link', { name: 'Cerrar' }))
    expect(screen.queryByTestId('hilo')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Nombrec1/ })).toHaveFocus()
  })

  it('con la lista visible sondea el "escribiendo" y en móvil con un hilo abierto no llama a la ruta', async () => {
    ancho(1280)
    const escritorio = renderPagina('/mensajes/c2')
    await screen.findByTestId('hilo')
    expect(chatService.escribiendoLista).toHaveBeenCalled()
    escritorio.unmount()
    chatService.escribiendoLista.mockClear()
    ancho(390)
    renderPagina('/mensajes/c2')
    await screen.findByTestId('hilo')
    expect(chatService.escribiendoLista).not.toHaveBeenCalled()
  })
})
