import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({
  construirUrl: (ruta) => `/api${ruta}`,
  ApiError: class ApiError extends Error {},
}))
vi.mock('../../services/chatService', () => ({
  chatService: { listar: vi.fn(), candidatos: vi.fn(), compartirEvento: vi.fn() },
}))

let autenticado = true
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'yo' } : null }),
}))

import { chatService } from '../../services/chatService'
import { ToastProvider } from '../feedback/Toast'
import HojaCompartir from './HojaCompartir'

const evento = {
  id: 'e1',
  titulo: 'Neon Nights',
  fechaEvento: '2026-11-28T23:30:00',
  horaEvento: '23:30',
  imagenPortada: '/img/p.jpg',
}

const persona = (id, nombre, username) => ({ id, nombre, apellido: 'Pereyra', username, fotoPerfil: '', privada: false })
const PERSONAS = [persona('u1', 'Lucía', 'lupe'), persona('u2', 'Juan', 'juant'), persona('u3', 'Martina', 'martu')]
const pagina = (contenido) => ({ contenido, pagina: 0, tamanio: 10, totalElementos: contenido.length, totalPaginas: 1 })
const conversacion = (usuario, extra = {}) => ({ id: `c-${usuario.id}`, usuario, soloLectura: false, noLeidos: 0, ...extra })

let onCerrar
const montar = () =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <HojaCompartir evento={evento} lugarNombre="Club Vértigo" onCerrar={onCerrar} />
      </ToastProvider>
    </MemoryRouter>
  )

const escribirPortapapeles = vi.fn()
function definirPortapapeles(impl) {
  escribirPortapapeles.mockReset().mockImplementation(impl)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: escribirPortapapeles } })
}
function definirShare(impl) {
  Object.defineProperty(navigator, 'share', { configurable: true, writable: true, value: impl })
}

beforeEach(() => {
  autenticado = true
  onCerrar = vi.fn()
  chatService.listar.mockReset().mockResolvedValue(pagina(PERSONAS.map((p) => conversacion(p))))
  chatService.candidatos.mockReset().mockResolvedValue(pagina([]))
  chatService.compartirEvento.mockReset().mockResolvedValue({ enviados: [], noEnviados: [] })
  definirPortapapeles(() => Promise.resolve())
  Reflect.deleteProperty(navigator, 'share')
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'share')
})

describe('HojaCompartir: estructura', () => {
  it('es un diálogo "Compartir este evento" con la fila del evento', async () => {
    montar()
    const dialogo = await screen.findByRole('dialog', { name: 'Compartir este evento' })
    expect(within(dialogo).getByText('Neon Nights')).toBeInTheDocument()
    expect(within(dialogo).getByText(/sáb 28 nov, 23:30 en Club Vértigo/i)).toBeInTheDocument()
  })

  it('anónimo: solo el evento y las opciones de enlace, sin lista ni pie ni llamadas al chat', async () => {
    autenticado = false
    montar()
    await screen.findByRole('dialog', { name: 'Compartir este evento' })
    expect(screen.getByRole('button', { name: /Copiar enlace/ })).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('button', { name: /^Enviar/ })).toBeNull()
    expect(chatService.listar).not.toHaveBeenCalled()
    expect(chatService.candidatos).not.toHaveBeenCalled()
  })

  it('Escape cierra la hoja', async () => {
    montar()
    await screen.findByRole('dialog', { name: 'Compartir este evento' })
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalled()
  })
})

describe('HojaCompartir: enlace', () => {
  it('"Copiar enlace" copia {origin}/evento/{id}, muestra "Enlace copiado" en el control y un Toast, sin cerrar', async () => {
    montar()
    await userEvent.click(await screen.findByRole('button', { name: /Copiar enlace/ }))
    expect(escribirPortapapeles).toHaveBeenCalledWith(`${window.location.origin}/evento/e1`)
    expect(await screen.findByRole('button', { name: /Enlace copiado/ })).toBeInTheDocument()
    expect(await screen.findByRole('status')).toHaveTextContent('Enlace copiado')
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('si el portapapeles falla muestra el enlace seleccionado y "Copiá el enlace desde acá."', async () => {
    definirPortapapeles(() => Promise.reject(new Error('denegado')))
    montar()
    await userEvent.click(await screen.findByRole('button', { name: /Copiar enlace/ }))
    const campo = await screen.findByRole('textbox', { name: 'Enlace del evento' })
    expect(campo).toHaveAttribute('readonly')
    expect(campo).toHaveValue(`${window.location.origin}/evento/e1`)
    expect(campo.selectionStart).toBe(0)
    expect(campo.selectionEnd).toBe(campo.value.length)
    expect(screen.getByText('Copiá el enlace desde acá.')).toBeInTheDocument()
  })

  it('sin navigator.share no existe "Otras apps" y el enlace ocupa la fila con campo y botón', async () => {
    montar()
    await screen.findByRole('dialog')
    expect(screen.queryByRole('button', { name: /Otras apps/ })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Enlace del evento' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copiar enlace/ })).toBeInTheDocument()
  })

  it('con navigator.share aparece "Otras apps" y comparte título, texto y enlace', async () => {
    const compartir = vi.fn().mockResolvedValue(undefined)
    definirShare(compartir)
    montar()
    await userEvent.click(await screen.findByRole('button', { name: /Otras apps/ }))
    expect(compartir).toHaveBeenCalledWith({
      title: 'Neon Nights',
      text: expect.stringContaining('Neon Nights'),
      url: `${window.location.origin}/evento/e1`,
    })
  })

  it('cancelar el compartir nativo (AbortError) no muestra ningún aviso', async () => {
    const cancelado = Object.assign(new Error('cancelado'), { name: 'AbortError' })
    definirShare(vi.fn().mockRejectedValue(cancelado))
    montar()
    await userEvent.click(await screen.findByRole('button', { name: /Otras apps/ }))
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('un fallo real del compartir nativo avisa con un Toast de error', async () => {
    definirShare(vi.fn().mockRejectedValue(new Error('no se pudo')))
    montar()
    await userEvent.click(await screen.findByRole('button', { name: /Otras apps/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/otras apps/i)
  })
})

describe('HojaCompartir: elegir amigos', () => {
  it('lista primero las conversaciones recientes escribibles (hasta 8) y deja afuera las de solo lectura', async () => {
    const muchas = Array.from({ length: 10 }, (_, i) => conversacion(persona(`m${i}`, `Amiga${i}`, `am${i}`)))
    chatService.listar.mockResolvedValue(pagina([conversacion(persona('x', 'Solo', 'lectura'), { soloLectura: true }), ...muchas]))
    montar()
    expect(await screen.findAllByRole('checkbox')).toHaveLength(8)
    expect(screen.queryByRole('checkbox', { name: /Solo/ })).toBeNull()
    expect(chatService.listar).toHaveBeenCalledWith(0, 20, expect.objectContaining({ signal: expect.anything() }))
  })

  it('sin conversaciones recientes usa los amigos candidatos', async () => {
    chatService.listar.mockResolvedValue(pagina([]))
    chatService.candidatos.mockResolvedValue(pagina([PERSONAS[0]]))
    montar()
    expect(await screen.findByRole('checkbox', { name: /Lucía/ })).toBeInTheDocument()
    expect(chatService.candidatos).toHaveBeenCalledWith('', expect.anything())
  })

  it('al escribir busca entre los candidatos (con debounce) y cancela la búsqueda anterior', async () => {
    chatService.candidatos.mockResolvedValue(pagina([persona('u9', 'Santi', 'santig')]))
    montar()
    await screen.findAllByRole('checkbox')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar amigos' }), 'san')
    await waitFor(() => expect(chatService.candidatos).toHaveBeenCalledTimes(1), { timeout: 2000 })
    expect(chatService.candidatos).toHaveBeenCalledWith('san', expect.objectContaining({ signal: expect.anything() }))
    expect(await screen.findByRole('checkbox', { name: /Santi/ })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /Lucía/ })).toBeNull()
  })

  it('una búsqueda sin resultados lo dice', async () => {
    chatService.candidatos.mockResolvedValue(pagina([]))
    montar()
    await screen.findAllByRole('checkbox')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar amigos' }), 'zzz')
    expect(await screen.findByText('No encontramos amigos con ese nombre.', undefined, { timeout: 2000 })).toBeInTheDocument()
  })

  it('cada fila es un checkbox accesible; el botón dice "Enviar" deshabilitado, "Enviar a 1 amigo" y "Enviar a 2 amigos"', async () => {
    montar()
    const lucia = await screen.findByRole('checkbox', { name: /Lucía/ })
    expect(lucia).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled()
    await userEvent.click(lucia)
    expect(lucia).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('button', { name: 'Enviar a 1 amigo' })).toBeEnabled()
    await userEvent.click(screen.getByRole('checkbox', { name: /Juan/ }))
    expect(screen.getByRole('checkbox', { name: /Juan/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('button', { name: 'Enviar a 2 amigos' })).toBeEnabled()
    await userEvent.click(lucia)
    expect(screen.getByRole('button', { name: 'Enviar a 1 amigo' })).toBeEnabled()
  })

  it('también se elige con el teclado (Espacio)', async () => {
    montar()
    const lucia = await screen.findByRole('checkbox', { name: /Lucía/ })
    lucia.focus()
    await userEvent.keyboard(' ')
    expect(lucia).toHaveAttribute('aria-checked', 'true')
  })

  it('el tope es 7: con 7 elegidas el resto se deshabilita y aparece el aviso', async () => {
    const ocho = Array.from({ length: 8 }, (_, i) => conversacion(persona(`m${i}`, `Amiga${i}`, `am${i}`)))
    chatService.listar.mockResolvedValue(pagina(ocho))
    montar()
    const filas = await screen.findAllByRole('checkbox')
    for (const fila of filas.slice(0, 7)) await userEvent.click(fila)
    expect(screen.getByText('Podés enviarlo a 7 personas por vez.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Amiga7/ })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(screen.getByRole('checkbox', { name: /Amiga7/ }))
    expect(screen.getByRole('checkbox', { name: /Amiga7/ })).toHaveAttribute('aria-checked', 'false')
    // soltar una vuelve a habilitar al resto
    await userEvent.click(screen.getByRole('checkbox', { name: /Amiga0/ }))
    expect(screen.getByRole('checkbox', { name: /Amiga7/ })).not.toHaveAttribute('aria-disabled', 'true')
    expect(screen.queryByText('Podés enviarlo a 7 personas por vez.')).toBeNull()
  })

  it('sin amigos muestra el estado vacío y las opciones de enlace siguen disponibles', async () => {
    chatService.listar.mockResolvedValue(pagina([]))
    chatService.candidatos.mockResolvedValue(pagina([]))
    montar()
    expect(await screen.findByText('Todavía no tenés amigos para enviarle esto.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copiar enlace/ })).toBeInTheDocument()
  })

  it('si no cargan los amigos avisa en la hoja sin romperla', async () => {
    chatService.listar.mockRejectedValue(new Error('x'))
    montar()
    expect(await screen.findByText('No pudimos cargar tus amigos. Probá de nuevo.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copiar enlace/ })).toBeInTheDocument()
  })
})

describe('HojaCompartir: envío', () => {
  async function elegirDos() {
    montar()
    await userEvent.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /Juan/ }))
  }

  it('envía a los elegidos con el mensaje opcional y, si salió bien a todos, cierra con un Toast', async () => {
    chatService.compartirEvento.mockResolvedValue({
      enviados: [{ usuarioId: 'u1', conversacionId: 'c1' }, { usuarioId: 'u2', conversacionId: 'c2' }],
      noEnviados: [],
    })
    await elegirDos()
    await userEvent.type(screen.getByRole('textbox', { name: 'Mensaje (opcional)' }), '¿Vamos?')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 2 amigos' }))
    expect(chatService.compartirEvento).toHaveBeenCalledWith('e1', ['u1', 'u2'], '¿Vamos?')
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(await screen.findByText('Enviado a 2 amigos')).toBeInTheDocument()
  })

  it('con uno solo el Toast dice "Enviado a {nombre}"', async () => {
    chatService.compartirEvento.mockResolvedValue({ enviados: [{ usuarioId: 'u1', conversacionId: 'c1' }], noEnviados: [] })
    montar()
    await userEvent.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 1 amigo' }))
    expect(await screen.findByText('Enviado a Lucía')).toBeInTheDocument()
    expect(onCerrar).toHaveBeenCalled()
  })

  it('mientras espera el pie queda deshabilitado', async () => {
    let resolver
    chatService.compartirEvento.mockReturnValue(new Promise((r) => { resolver = r }))
    await elegirDos()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 2 amigos' }))
    expect(screen.getByRole('button', { name: 'Enviando…' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Mensaje (opcional)' })).toBeDisabled()
    resolver({ enviados: [{ usuarioId: 'u1', conversacionId: 'c1' }], noEnviados: ['u2'] })
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
  })

  it('parcial: cierra igual y el Toast suma "No se pudo enviar a n."', async () => {
    chatService.compartirEvento.mockResolvedValue({ enviados: [{ usuarioId: 'u1', conversacionId: 'c1' }], noEnviados: ['u2'] })
    await elegirDos()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 2 amigos' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(await screen.findByText('Enviado a Lucía. No se pudo enviar a 1.')).toBeInTheDocument()
  })

  it('a nadie: queda abierta con una alerta y sin cerrar', async () => {
    chatService.compartirEvento.mockResolvedValue({ enviados: [], noEnviados: ['u1', 'u2'] })
    await elegirDos()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 2 amigos' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos enviarlo. Solo podés escribirle a tus amigos.')
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('429: queda abierta con la alerta del servidor y conserva la selección', async () => {
    chatService.compartirEvento.mockRejectedValue(Object.assign(new Error('Estás enviando mensajes muy rápido. Probá de nuevo en un momento.'), { status: 429 }))
    await elegirDos()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 2 amigos' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Estás enviando mensajes muy rápido.')
    expect(onCerrar).not.toHaveBeenCalled()
    expect(screen.getByRole('checkbox', { name: /Lucía/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('button', { name: 'Enviar a 2 amigos' })).toBeEnabled()
  })

  it('el mensaje opcional se limita a 1000 caracteres', async () => {
    montar()
    await screen.findAllByRole('checkbox')
    expect(screen.getByRole('textbox', { name: 'Mensaje (opcional)' })).toHaveAttribute('maxlength', '1000')
  })

  it('sin texto no manda texto', async () => {
    chatService.compartirEvento.mockResolvedValue({ enviados: [{ usuarioId: 'u1', conversacionId: 'c1' }], noEnviados: [] })
    montar()
    await userEvent.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a 1 amigo' }))
    expect(chatService.compartirEvento).toHaveBeenCalledWith('e1', ['u1'], '')
  })
})
