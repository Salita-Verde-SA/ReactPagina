import { describe, it, expect, vi, beforeEach } from 'vitest'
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
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ autenticado: true, usuario: { id: 'yo' } }) }))

import { chatService } from '../../services/chatService'
import { ToastProvider } from '../feedback/Toast'
import HojaCompartir from './HojaCompartir'

const evento = { id: 'e1', titulo: 'Neon Nights', fechaEvento: '2026-11-28T23:30:00', horaEvento: '23:30', imagenPortada: '/img/p.jpg' }
const persona = (id, nombre, username) => ({ id, nombre, apellido: 'Paz', username, fotoPerfil: '', privada: false })
const directa = (u) => ({ id: `c-${u.id}`, tipo: 'DIRECTA', usuario: u, soloLectura: false, noLeidos: 0 })
const grupo = (id, nombre, extra = {}) => ({
  id,
  tipo: 'GRUPO',
  usuario: null,
  soloLectura: false,
  noLeidos: 0,
  grupo: { nombre, tieneFoto: false, fotoVersion: null, cantidadMiembros: 4, avatares: [persona('x', 'Xi', 'xi')], soyAdmin: false },
  ...extra,
})
const pagina = (contenido) => ({ contenido, pagina: 0, tamanio: 20, totalElementos: contenido.length, totalPaginas: 1 })

let onCerrar
const montar = () =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <HojaCompartir evento={evento} lugarNombre="Club" onCerrar={onCerrar} />
      </ToastProvider>
    </MemoryRouter>
  )

const U1 = persona('u1', 'Lucía', 'lupe')
const U2 = persona('u2', 'Juan', 'juant')

beforeEach(() => {
  onCerrar = vi.fn()
  chatService.listar.mockReset().mockResolvedValue(pagina([directa(U1), grupo('g1', 'Previa sábado'), directa(U2), grupo('g2', 'Cumple Lu')]))
  chatService.candidatos.mockReset().mockResolvedValue(pagina([]))
  chatService.compartirEvento.mockReset().mockResolvedValue({ enviados: [], noEnviados: [], gruposNoEnviados: [] })
})

describe('HojaCompartir: grupos', () => {
  it('muestra los grupos entre las conversaciones recientes con sus avatares apilados y sin romperse', async () => {
    montar()
    const fila = await screen.findByRole('checkbox', { name: /Previa sábado/ })
    expect(within(fila).getByRole('group', { name: 'Previa sábado' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Lucía/ })).toBeInTheDocument()
  })

  it('el pie dice "Enviar a n" con el total de personas y grupos elegidos y envía ambos', async () => {
    chatService.compartirEvento.mockResolvedValue({
      enviados: [{ usuarioId: 'u1', conversacionId: 'c-u1' }, { usuarioId: null, conversacionId: 'g1' }],
      noEnviados: [],
      gruposNoEnviados: [],
    })
    const user = userEvent.setup()
    montar()
    await user.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await user.click(screen.getByRole('checkbox', { name: /Previa sábado/ }))
    await user.click(screen.getByRole('button', { name: 'Enviar a 2' }))
    await waitFor(() => expect(chatService.compartirEvento).toHaveBeenCalledWith('e1', ['u1'], '', ['g1']))
    expect(await screen.findByText('Enviado a 2 chats')).toBeInTheDocument()
    expect(onCerrar).toHaveBeenCalled()
  })

  it('solo grupos: manda destinatarios vacíos y nombra al grupo si es uno solo', async () => {
    chatService.compartirEvento.mockResolvedValue({ enviados: [{ usuarioId: null, conversacionId: 'g2' }], noEnviados: [], gruposNoEnviados: [] })
    const user = userEvent.setup()
    montar()
    await user.click(await screen.findByRole('checkbox', { name: /Cumple Lu/ }))
    await user.click(screen.getByRole('button', { name: 'Enviar a 1' }))
    await waitFor(() => expect(chatService.compartirEvento).toHaveBeenCalledWith('e1', [], '', ['g2']))
    expect(await screen.findByText('Enviado a Cumple Lu')).toBeInTheDocument()
  })

  it('los grupos no enviados se cuentan en el aviso sin decir el motivo', async () => {
    chatService.compartirEvento.mockResolvedValue({
      enviados: [{ usuarioId: 'u1', conversacionId: 'c-u1' }],
      noEnviados: [],
      gruposNoEnviados: ['g1'],
    })
    const user = userEvent.setup()
    montar()
    await user.click(await screen.findByRole('checkbox', { name: /Lucía/ }))
    await user.click(screen.getByRole('checkbox', { name: /Previa sábado/ }))
    await user.click(screen.getByRole('button', { name: 'Enviar a 2' }))
    expect(await screen.findByText(/No se pudo enviar a 1/)).toBeInTheDocument()
  })

  it('el tope de 7 cuenta personas y grupos juntos', async () => {
    const personas = Array.from({ length: 6 }, (_, i) => persona(`p${i}`, `Amigo${i}`, `a${i}`))
    chatService.listar.mockResolvedValue(pagina([grupo('g1', 'Previa sábado'), ...personas.map(directa), directa(U1)]))
    const user = userEvent.setup()
    montar()
    await user.click(await screen.findByRole('checkbox', { name: /Previa sábado/ }))
    for (const p of personas) await user.click(screen.getByRole('checkbox', { name: new RegExp(p.nombre) }))
    expect(screen.getByRole('checkbox', { name: /Lucía/ })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText(/hasta 7|7 personas/)).toBeInTheDocument()
  })

  it('no deja elegir más de 3 grupos', async () => {
    chatService.listar.mockResolvedValue(pagina([grupo('g1', 'Uno'), grupo('g2', 'Dos'), grupo('g3', 'Tres'), grupo('g4', 'Cuatro'), directa(U1)]))
    const user = userEvent.setup()
    montar()
    for (const n of ['Uno', 'Dos', 'Tres']) await user.click(await screen.findByRole('checkbox', { name: new RegExp(`^${n}`) }))
    expect(screen.getByRole('checkbox', { name: /Cuatro/ })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('checkbox', { name: /Lucía/ })).not.toHaveAttribute('aria-disabled', 'true')
  })

  it('al buscar filtra también los grupos por nombre', async () => {
    chatService.candidatos.mockResolvedValue(pagina([persona('u3', 'Previa Pedro', 'pp')]))
    const user = userEvent.setup()
    montar()
    await screen.findByRole('checkbox', { name: /Previa sábado/ })
    await user.type(screen.getByRole('searchbox'), 'cumple')
    await waitFor(() => expect(chatService.candidatos).toHaveBeenCalledWith('cumple', expect.anything()))
    expect(await screen.findByRole('checkbox', { name: /Cumple Lu/ })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /Previa sábado/ })).toBeNull()
  })

  it('sin grupos ni amistades conserva el estado vacío de siempre', async () => {
    chatService.listar.mockResolvedValue(pagina([]))
    montar()
    expect(await screen.findByText(/Todavía no tenés amigos/)).toBeInTheDocument()
  })
})
