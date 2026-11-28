import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({
  construirUrl: (ruta) => `/api${ruta}`,
  ApiError: class ApiError extends Error {},
}))
vi.mock('../../services/chatService', () => ({
  chatService: {
    listar: vi.fn(),
    candidatos: vi.fn(),
    compartirEvento: vi.fn(),
    compartirLugar: vi.fn(),
    compartirPerfil: vi.fn(),
  },
}))

let autenticado = true
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'yo' } : null }),
}))

import { chatService } from '../../services/chatService'
import { ToastProvider } from '../feedback/Toast'
import HojaCompartir from './HojaCompartir'

const lugar = { id: 'l1', nombre: 'Club Vértigo', tipo: 'BOLICHE', localidad: 'GODOY_CRUZ', logo: '/img/logo.png', verificado: true }
const perfil = { id: 'u9', username: 'martina', nombre: 'Martina', apellido: 'Paz', fotoPerfil: '', verificado: true }

const persona = (id, nombre, username) => ({ id, nombre, apellido: 'Pereyra', username, fotoPerfil: '', privada: false })
const PERSONAS = [persona('u1', 'Lucía', 'lupe'), persona('u2', 'Juan', 'juant')]
const pagina = (contenido) => ({ contenido, pagina: 0, tamanio: 10, totalElementos: contenido.length, totalPaginas: 1 })
const conversacion = (usuario) => ({ id: `c-${usuario.id}`, usuario, soloLectura: false, noLeidos: 0 })

let onCerrar
const montar = (contenido) =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <HojaCompartir contenido={contenido} onCerrar={onCerrar} />
      </ToastProvider>
    </MemoryRouter>
  )

function definirShare(impl) {
  Object.defineProperty(navigator, 'share', { configurable: true, writable: true, value: impl })
}

beforeEach(() => {
  autenticado = true
  onCerrar = vi.fn()
  chatService.listar.mockReset().mockResolvedValue(pagina(PERSONAS.map(conversacion)))
  chatService.candidatos.mockReset().mockResolvedValue(pagina([]))
  chatService.compartirEvento.mockReset().mockResolvedValue({ enviados: [], noEnviados: [] })
  chatService.compartirLugar.mockReset().mockResolvedValue({ enviados: [{ usuarioId: 'u1', conversacionId: 'c-u1' }], noEnviados: [] })
  chatService.compartirPerfil.mockReset().mockResolvedValue({ enviados: [{ usuarioId: 'u1', conversacionId: 'c-u1' }], noEnviados: [] })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue() } })
  Reflect.deleteProperty(navigator, 'share')
})
afterEach(() => Reflect.deleteProperty(navigator, 'share'))

describe('HojaCompartir: lugar', () => {
  it('título, fila con nombre, tick y "{Tipo} · {Localidad}" y enlace /lugar/{id}', async () => {
    montar({ tipo: 'lugar', lugar })
    const dialogo = await screen.findByRole('dialog', { name: 'Compartir este lugar' })
    expect(within(dialogo).getByText('Club Vértigo')).toBeInTheDocument()
    expect(within(dialogo).getByText('Boliches · Godoy Cruz')).toBeInTheDocument()
    expect(dialogo.querySelector('.ui-compartir__evento .ui-tick')).not.toBeNull()
    expect(screen.getByRole('textbox', { name: 'Enlace del lugar' })).toHaveValue(`${window.location.origin}/lugar/l1`)
  })

  it('"Otras apps" comparte el nombre del lugar y su enlace', async () => {
    const compartir = vi.fn().mockResolvedValue(undefined)
    definirShare(compartir)
    montar({ tipo: 'lugar', lugar })
    await userEvent.click(await screen.findByRole('button', { name: /Otras apps/ }))
    expect(compartir).toHaveBeenCalledWith({
      title: 'Club Vértigo',
      text: 'Club Vértigo: mirá este lugar en Rumble',
      url: `${window.location.origin}/lugar/l1`,
    })
  })

  it('envía con compartirLugar (no con evento ni perfil) y avisa con un Toast', async () => {
    montar({ tipo: 'lugar', lugar })
    await userEvent.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 1 amigo' }))
    expect(chatService.compartirLugar).toHaveBeenCalledWith('l1', ['u1'], '')
    expect(chatService.compartirEvento).not.toHaveBeenCalled()
    expect(chatService.compartirPerfil).not.toHaveBeenCalled()
    expect(await screen.findByText(/Enviado a Lucía/)).toBeInTheDocument()
    expect(onCerrar).toHaveBeenCalled()
  })

  it('un 404 deja la hoja abierta con la Alerta "Este lugar ya no está disponible."', async () => {
    chatService.compartirLugar.mockRejectedValue(Object.assign(new Error('Lugar no encontrado'), { status: 404 }))
    montar({ tipo: 'lugar', lugar })
    await userEvent.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 1 amigo' }))
    expect(await screen.findByText('Este lugar ya no está disponible.')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('anónimo: solo el enlace, sin llamadas al chat', async () => {
    autenticado = false
    montar({ tipo: 'lugar', lugar })
    await screen.findByRole('dialog', { name: 'Compartir este lugar' })
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(chatService.listar).not.toHaveBeenCalled()
  })
})

describe('HojaCompartir: perfil', () => {
  it('título, fila con avatar, nombre, tick y @username, y enlace /perfil/{username}', async () => {
    montar({ tipo: 'perfil', perfil })
    const dialogo = await screen.findByRole('dialog', { name: 'Compartir este perfil' })
    expect(within(dialogo).getByText('Martina Paz')).toBeInTheDocument()
    expect(within(dialogo).getByText('@martina')).toBeInTheDocument()
    expect(dialogo.querySelector('.ui-compartir__evento .ui-tick')).not.toBeNull()
    expect(screen.getByRole('textbox', { name: 'Enlace del perfil' })).toHaveValue(`${window.location.origin}/perfil/martina`)
  })

  it('"Copiar enlace" copia la URL del perfil', async () => {
    montar({ tipo: 'perfil', perfil })
    await userEvent.click(await screen.findByRole('button', { name: /Copiar enlace/ }))
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(`${window.location.origin}/perfil/martina`)
  })

  it('envía con compartirPerfil usando el id de la persona y con grupos como cuarto argumento', async () => {
    chatService.listar.mockResolvedValue(
      pagina([
        ...PERSONAS.map(conversacion),
        { id: 'g1', tipo: 'GRUPO', grupo: { nombre: 'Los pibes', avatares: [], cantidadMiembros: 3 } },
      ])
    )
    montar({ tipo: 'perfil', perfil })
    await userEvent.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /Los pibes/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 2' }))
    expect(chatService.compartirPerfil).toHaveBeenCalledWith('u9', ['u1'], '', ['g1'])
  })

  it('un 404 deja la hoja abierta con la Alerta "Este perfil no está disponible."', async () => {
    chatService.compartirPerfil.mockRejectedValue(Object.assign(new Error('Perfil no encontrado'), { status: 404 }))
    montar({ tipo: 'perfil', perfil })
    await userEvent.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 1 amigo' }))
    expect(await screen.findByText('Este perfil no está disponible.')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('el evento sigue funcionando con la prop evento de siempre', async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <HojaCompartir evento={{ id: 'e1', titulo: 'Neon', imagenPortada: '/img/p.jpg' }} lugarNombre="Club" onCerrar={onCerrar} />
        </ToastProvider>
      </MemoryRouter>
    )
    expect(await screen.findByRole('dialog', { name: 'Compartir este evento' })).toBeInTheDocument()
  })
})
