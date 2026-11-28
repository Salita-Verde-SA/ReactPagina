import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

vi.mock('../../services/chatService', () => ({ chatService: { candidatos: vi.fn(), iniciar: vi.fn(), escribiendoLista: vi.fn() } }))

import { chatService } from '../../services/chatService'
import PanelConversaciones from './PanelConversaciones'

const conv = (id, nombre, username, previa = 'hola') => ({
  id,
  usuario: { id: `u-${id}`, username, nombre, apellido: '', fotoPerfil: '', estadoActividad: null },
  ultimoMensaje: { autorId: `u-${id}`, texto: previa, creado: '2026-11-22T12:00:00Z' },
  actualizada: '2026-11-22T12:00:00Z',
  noLeidos: 0,
  soloLectura: false,
})
const amigo = (id, username, nombre, apellido = '') => ({ id, username, nombre, apellido, fotoPerfil: '', privada: false })
const pagina = (contenido) => ({ contenido, pagina: 0, tamanio: 10, totalElementos: contenido.length, totalPaginas: 1 })

function Ruta() {
  return <p data-testid="ruta">{useLocation().pathname}</p>
}

const conversaciones = [conv('c1', 'José', 'jose.p'), conv('c2', 'Ana', 'ana.g')]
const montar = (props = {}) =>
  render(
    <MemoryRouter initialEntries={['/mensajes']}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <PanelConversaciones conversaciones={conversaciones} cargando={false} error={null} reintentar={vi.fn()} usuarioId="yo" {...props} />
              <Ruta />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  )

let usuario
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  chatService.candidatos.mockReset().mockResolvedValue(pagina([]))
  chatService.iniciar.mockReset().mockResolvedValue({ id: 'nueva' })
  chatService.escribiendoLista.mockReset().mockResolvedValue({ conversaciones: [] })
})
afterEach(() => vi.useRealTimers())

const lupa = () => screen.getByRole('button', { name: 'Buscar en mensajes' })
const campo = () => screen.getByRole('searchbox', { name: 'Buscar en mensajes' })
const escribir = async (texto) => {
  await usuario.click(lupa())
  await usuario.type(campo(), texto)
  await act(async () => {
    vi.advanceTimersByTime(300)
  })
}

describe('PanelConversaciones', () => {
  it('muestra el título y la lupa colapsada con las conversaciones', () => {
    montar()
    expect(screen.getByRole('heading', { level: 1, name: 'Mensajes' })).toBeInTheDocument()
    expect(lupa()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('link', { name: /José/ })).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('la lupa expande el campo con foco y Escape lo colapsa devolviendo el foco', async () => {
    montar()
    await usuario.click(lupa())
    expect(campo()).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Buscar en mensajes' })).not.toBeInTheDocument()
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    await waitFor(() => expect(lupa()).toHaveFocus())
  })

  it('el botón × limpia y colapsa', async () => {
    montar()
    await usuario.click(lupa())
    await usuario.type(campo(), 'jo')
    await usuario.click(screen.getByRole('button', { name: 'Cerrar búsqueda' }))
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ana/ })).toBeInTheDocument()
  })

  it('filtra conversaciones por nombre o usuario sin acentos ni mayúsculas', async () => {
    montar()
    await escribir('JOSE')
    expect(screen.getByRole('link', { name: /José/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Ana/ })).not.toBeInTheDocument()
    await usuario.clear(campo())
    await usuario.type(campo(), 'ana.g')
    expect(screen.getByRole('link', { name: /Ana/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /José/ })).not.toBeInTheDocument()
  })

  it('con debounce de 250 ms pide los amigos una sola vez con la consulta final', async () => {
    montar()
    await usuario.click(lupa())
    await usuario.type(campo(), 'bea')
    expect(chatService.candidatos).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(260)
    })
    expect(chatService.candidatos).toHaveBeenCalledTimes(1)
    expect(chatService.candidatos).toHaveBeenCalledWith('bea', expect.objectContaining({ signal: expect.anything() }))
  })

  it('aborta la consulta anterior al cambiar el texto', async () => {
    let senal
    chatService.candidatos.mockImplementationOnce((_q, opciones) => {
      senal = opciones.signal
      return new Promise(() => {})
    })
    montar()
    await escribir('be')
    expect(senal.aborted).toBe(false)
    await usuario.type(campo(), 'a')
    expect(senal.aborted).toBe(true)
  })

  it('muestra la sección Amigos y al elegir uno crea la conversación y navega', async () => {
    chatService.candidatos.mockResolvedValue(pagina([amigo('u9', 'bea', 'Bea', 'Paz')]))
    montar()
    await escribir('bea')
    expect(await screen.findByRole('heading', { level: 2, name: 'Amigos' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /Bea Paz/ }))
    expect(chatService.iniciar).toHaveBeenCalledWith('u9')
    expect(await screen.findByText('/mensajes/nueva')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('no repite como amigo a quien ya aparece en las conversaciones', async () => {
    chatService.candidatos.mockResolvedValue(pagina([amigo('u-c1', 'jose.p', 'José')]))
    montar()
    await escribir('jose')
    await act(async () => {})
    expect(screen.queryByRole('button', { name: /José/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /José/ })).toBeInTheDocument()
  })

  it('sin resultados muestra el texto plano', async () => {
    montar()
    await escribir('zzz')
    expect(await screen.findByText('No encontramos amigos con ese nombre.')).toBeInTheDocument()
  })

  it('si falla crear la conversación avisa y no navega', async () => {
    chatService.candidatos.mockResolvedValue(pagina([amigo('u9', 'bea', 'Bea')]))
    chatService.iniciar.mockRejectedValue(Object.assign(new Error('x'), { status: 403 }))
    montar()
    await escribir('bea')
    await usuario.click(await screen.findByRole('button', { name: /Bea/ }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByTestId('ruta')).toHaveTextContent('/mensajes')
  })

  it('ArrowDown desde el campo pasa el foco al primer resultado', async () => {
    chatService.candidatos.mockResolvedValue(pagina([amigo('u9', 'bea', 'Bea')]))
    montar()
    await escribir('b')
    await screen.findByRole('button', { name: /Bea/ })
    await usuario.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', { name: /Bea/ })).toHaveFocus()
  })

  it('en carga y error sin búsqueda conserva el esqueleto y el reintento', () => {
    const { unmount } = montar({ cargando: true })
    expect(screen.getByRole('status', { name: 'Cargando conversaciones…' })).toBeInTheDocument()
    unmount()
    montar({ error: new Error('x') })
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('pinta "escribiendo…" en la fila de la conversación que devuelve el sondeo', async () => {
    chatService.escribiendoLista.mockResolvedValue({ conversaciones: [{ id: 'c2', personas: [{ id: 'u-c2', nombre: 'Ana' }] }] })
    montar()
    expect(await screen.findByText('escribiendo…')).toBeInTheDocument()
    expect(screen.getByText('hola', { selector: '.chat-lista__previa' })).toBeInTheDocument()
  })
})
