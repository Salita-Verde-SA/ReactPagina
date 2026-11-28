import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

vi.mock('../../hooks/useMensajes', () => ({ useMensajes: vi.fn() }))

import { useMensajes } from '../../hooks/useMensajes'
import { ConfirmarProvider } from '../feedback/Confirmar'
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
    eliminar: vi.fn().mockResolvedValue(undefined),
    ahoraServidor: () => Date.parse('2026-11-22T12:03:00Z'),
  }
  useMensajes.mockImplementation(() => hook)
})

const renderHilo = (props = {}) =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <HiloMensajes conversacion={conversacion} usuarioId="yo" {...props} />
        </ConfirmarProvider>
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

  describe('eliminar mensajes', () => {
    const lapida = (id, autorId) => ({ id, autorId, texto: null, eliminado: true, borrableHasta: null, creado: iso(10, 5) })
    const vigente = (id, texto) => ({ ...msg(id, 'yo', texto), eliminado: false, borrableHasta: '2026-11-22T12:05:00Z' })

    it('la lápida del otro dice "Se eliminó este mensaje" y la propia "Eliminaste este mensaje", sin texto original', () => {
      hook.mensajes = [lapida('1', 'u2'), lapida('2', 'yo')]
      renderHilo()
      expect(screen.getByText('Se eliminó este mensaje').closest('.chat-burbuja')).toHaveClass('chat-burbuja--lapida', 'chat-burbuja--ajena')
      expect(screen.getByText('Eliminaste este mensaje').closest('.chat-burbuja')).toHaveClass('chat-burbuja--lapida', 'chat-burbuja--mia')
    })

    it('una lápida solo ofrece "Eliminar para mí"', async () => {
      hook.mensajes = [lapida('1', 'yo')]
      renderHilo()
      await userEvent.click(screen.getByRole('button', { name: 'Más opciones' }))
      expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Eliminar para mí'])
    })

    it('"Eliminar para todos" solo aparece en mis mensajes vigentes y no en los ajenos', async () => {
      hook.mensajes = [msg('1', 'u2', 'del otro'), vigente('2', 'mio')]
      renderHilo()
      const botones = screen.getAllByRole('button', { name: 'Más opciones' })
      await userEvent.click(botones[0])
      expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Eliminar para mí'])
      await userEvent.keyboard('{Escape}')
      await userEvent.click(botones[1])
      expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Eliminar para todos', 'Eliminar para mí'])
    })

    it('un mensaje propio vencido según la hora del servidor ya no ofrece "para todos"', async () => {
      hook.ahoraServidor = () => Date.parse('2026-11-22T12:06:00Z')
      hook.mensajes = [vigente('1', 'mio')]
      renderHilo()
      await userEvent.click(screen.getByRole('button', { name: 'Más opciones' }))
      expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Eliminar para mí'])
    })

    it('pide confirmación y, al confirmar, elimina para todos por el hook', async () => {
      hook.mensajes = [vigente('1', 'mio')]
      renderHilo()
      await userEvent.click(screen.getByRole('button', { name: 'Más opciones' }))
      await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar para todos' }))
      const dialogo = await screen.findByRole('dialog', { name: '¿Eliminar para todos?' })
      expect(within(dialogo).getByText('Se va a borrar para vos y para Bea.')).toBeInTheDocument()
      expect(hook.eliminar).not.toHaveBeenCalled()
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Eliminar' }))
      expect(hook.eliminar).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }), 'todos')
    })

    it('cancelar la confirmación no llama al servicio', async () => {
      hook.mensajes = [msg('1', 'u2', 'hola')]
      renderHilo()
      await userEvent.click(screen.getByRole('button', { name: 'Más opciones' }))
      await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar para mí' }))
      const dialogo = await screen.findByRole('dialog', { name: '¿Eliminar para vos?' })
      expect(within(dialogo).getByText('Bea lo va a seguir viendo.')).toBeInTheDocument()
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
      expect(hook.eliminar).not.toHaveBeenCalled()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('confirmar "Eliminar para mí" elimina con alcance mi', async () => {
      hook.mensajes = [msg('1', 'u2', 'hola')]
      renderHilo()
      await userEvent.click(screen.getByRole('button', { name: 'Más opciones' }))
      await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar para mí' }))
      await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' }))
      expect(hook.eliminar).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }), 'mi')
    })

    it('si el servidor falla muestra un Toast con el error', async () => {
      hook.eliminar.mockRejectedValue(Object.assign(new Error('x'), { status: 409, message: 'Ya pasaron 5 minutos: solo podés eliminarlo para vos.' }))
      hook.mensajes = [vigente('1', 'mio')]
      renderHilo()
      await userEvent.click(screen.getByRole('button', { name: 'Más opciones' }))
      await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar para todos' }))
      await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' }))
      expect(await screen.findByText(/Ya pasaron 5 minutos/)).toBeInTheDocument()
    })

    it('la pulsación larga (500 ms, táctil) abre el menú', () => {
      vi.useFakeTimers()
      try {
        hook.mensajes = [msg('1', 'u2', 'hola')]
        renderHilo()
        const burbuja = screen.getByText('hola').closest('.chat-burbuja')
        fireEvent.pointerDown(burbuja, { pointerType: 'touch', clientX: 10, clientY: 10 })
        act(() => { vi.advanceTimersByTime(499) })
        expect(screen.queryByRole('menu')).not.toBeInTheDocument()
        act(() => { vi.advanceTimersByTime(1) })
        expect(screen.getByRole('menu', { name: 'Opciones del mensaje' })).toBeInTheDocument()
      } finally {
        vi.useRealTimers()
      }
    })
  })

  describe('mensajes de lugar y de perfil compartidos', () => {
    const lugar = { id: 'l1', nombre: 'Club Vértigo', tipo: 'BOLICHE', localidad: 'GODOY_CRUZ', foto: '/img/l.jpg', verificado: true }
    const perfil = { id: 'u9', username: 'martina', nombre: 'Martina', fotoPerfil: '', verificado: false, privada: true }
    const tarjeta = (id, autorId, extra) => ({ ...msg(id, autorId, null), ...extra })

    it('un lugar compartido es una tarjeta enlazada dentro de una burbuja de tarjeta', () => {
      hook.mensajes = [tarjeta('1', 'u2', { tipo: 'LUGAR', lugar, texto: '¿Este finde?' })]
      const { container } = renderHilo()
      expect(screen.getByRole('link', { name: /Club Vértigo/ })).toHaveAttribute('href', '/lugar/l1')
      expect(screen.getByText('¿Este finde?')).toBeInTheDocument()
      expect(container.querySelector('.chat-burbuja')).toHaveClass('chat-burbuja--evento', 'chat-burbuja--ajena')
      expect(container.querySelector('.chat-burbuja__texto')).toBeNull()
    })

    it('un perfil compartido propio lleva hora, "Visto" y menú como cualquier burbuja', () => {
      hook.mensajes = [tarjeta('1', 'yo', { tipo: 'PERFIL', perfil })]
      hook.vistoHastaId = '1'
      const { container } = renderHilo()
      const burbuja = container.querySelector('.chat-burbuja')
      expect(within(burbuja).getByRole('link', { name: /Martina/ })).toHaveAttribute('href', '/perfil/martina')
      expect(within(burbuja).getByText('Cuenta privada')).toBeInTheDocument()
      expect(within(burbuja).getByText('Visto')).toBeInTheDocument()
      expect(within(burbuja).getByText('10:05')).toBeInTheDocument()
      expect(within(burbuja).getByRole('button', { name: 'Más opciones' })).toBeInTheDocument()
    })

    it('con lugar o perfil nulos muestran el reemplazo y no enlazan', () => {
      hook.mensajes = [tarjeta('1', 'u2', { tipo: 'LUGAR', lugar: null }), tarjeta('2', 'u2', { tipo: 'PERFIL', perfil: null })]
      renderHilo()
      expect(screen.getByText('Este lugar ya no está disponible.')).toBeInTheDocument()
      expect(screen.getByText('Este perfil no está disponible.')).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: /Cuenta|Club|Martina/ })).toBeNull()
    })

    it('una lápida de lugar o perfil es una lápida normal, sin tarjeta', () => {
      hook.mensajes = [tarjeta('1', 'u2', { tipo: 'LUGAR', eliminado: true, lugar: null }), tarjeta('2', 'yo', { tipo: 'PERFIL', eliminado: true, perfil: null })]
      renderHilo()
      expect(screen.getByText('Se eliminó este mensaje')).toBeInTheDocument()
      expect(screen.getByText('Eliminaste este mensaje')).toBeInTheDocument()
      expect(screen.queryByText('Este lugar ya no está disponible.')).toBeNull()
    })

    it('un tipo desconocido muestra un reemplazo neutro sin romper el resto del hilo', () => {
      hook.mensajes = [msg('1', 'u2', 'antes'), tarjeta('2', 'u2', { tipo: 'FOTO', texto: 'secreto' }), msg('3', 'yo', 'después')]
      renderHilo()
      expect(screen.getByText('Este mensaje no se puede mostrar en esta versión.')).toBeInTheDocument()
      expect(screen.getByText('antes')).toBeInTheDocument()
      expect(screen.getByText('después')).toBeInTheDocument()
    })
  })

  describe('mensajes de evento compartido', () => {
    const evento = (extra = {}) => ({
      id: 'e1', titulo: 'Neon Nights', fechaEvento: '2099-11-28T23:30:00', horaEvento: '23:30', lugarNombre: 'Club Vértigo', portada: '/img/p.jpg', ...extra,
    })
    const mensajeEvento = (id, autorId, extra = {}) => ({ ...msg(id, autorId, null), tipo: 'EVENTO', evento: evento(), ...extra })

    it('un evento compartido se muestra como tarjeta enlazada y no como burbuja de texto', () => {
      hook.mensajes = [mensajeEvento('1', 'u2', { texto: '¿Vamos?' })]
      const { container } = renderHilo()
      const tarjeta = screen.getByRole('link', { name: /Neon Nights/ })
      expect(tarjeta).toHaveAttribute('href', '/evento/e1')
      expect(screen.getByText('¿Vamos?')).toBeInTheDocument()
      expect(container.querySelector('.chat-burbuja')).toHaveClass('chat-burbuja--evento', 'chat-burbuja--ajena')
      expect(container.querySelector('.chat-burbuja__texto')).toBeNull()
    })

    it('mantiene la hora, "Visto" y el menú de acciones como cualquier burbuja', () => {
      hook.mensajes = [mensajeEvento('1', 'yo')]
      hook.vistoHastaId = '1'
      const { container } = renderHilo()
      const burbuja = container.querySelector('.chat-burbuja')
      expect(burbuja).toHaveClass('chat-burbuja--mia', 'chat-burbuja--evento')
      expect(within(burbuja).getByText('Visto')).toBeInTheDocument()
      expect(within(burbuja).getByText('10:05')).toBeInTheDocument()
      expect(within(burbuja).getByRole('button', { name: 'Más opciones' })).toBeInTheDocument()
    })

    it('con evento null muestra el reemplazo y no enlaza', () => {
      hook.mensajes = [mensajeEvento('1', 'u2', { evento: null })]
      renderHilo()
      expect(screen.getByText('Este evento ya no está disponible.')).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: /Neon/ })).toBeNull()
    })

    it('una lápida de evento es una lápida normal, sin tarjeta', () => {
      hook.mensajes = [{ ...msg('1', 'yo', null), tipo: 'EVENTO', evento: null, eliminado: true }, { ...msg('2', 'u2', null), tipo: 'EVENTO', evento: null, eliminado: true }]
      const { container } = renderHilo()
      expect(screen.getByText('Eliminaste este mensaje')).toBeInTheDocument()
      expect(screen.getByText('Se eliminó este mensaje')).toBeInTheDocument()
      expect(container.querySelector('.tarjeta-evento-chat')).toBeNull()
      expect(container.querySelector('.chat-burbuja--evento')).toBeNull()
    })

    it('un mensaje sin tipo (anterior a los eventos) sigue siendo texto', () => {
      hook.mensajes = [msg('1', 'u2', 'hola')]
      const { container } = renderHilo()
      expect(container.querySelector('.chat-burbuja')).not.toHaveClass('chat-burbuja--evento')
      expect(screen.getByText('hola')).toBeInTheDocument()
    })
  })
})
