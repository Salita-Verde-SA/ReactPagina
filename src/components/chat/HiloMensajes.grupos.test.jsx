import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

vi.mock('../../hooks/useMensajes', () => ({ useMensajes: vi.fn() }))
vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}`, ApiError: class ApiError extends Error {} }))
vi.mock('../../services/chatService', () => ({ chatService: { miembros: vi.fn() } }))

import { useMensajes } from '../../hooks/useMensajes'
import { chatService } from '../../services/chatService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import HiloMensajes from './HiloMensajes'

const hoy = new Date()
const iso = (h, min) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), h, min).toISOString()
const autor = (id, nombre) => ({ id, nombre, username: nombre.toLowerCase(), fotoPerfil: '' })
const msg = (id, autorId, nombreAutor, texto, h = 10, min = 5) => ({
  id,
  autorId,
  texto,
  creado: iso(h, min),
  tipo: 'TEXTO',
  autor: autor(autorId, nombreAutor),
})
const persona = (id, nombre, esVos = false) => ({ id, nombre, alguien: false, esVos })
const sistema = (id, accion, actor, objetivos = [], nombre) => ({
  id,
  autorId: null,
  texto: null,
  creado: iso(9, 0),
  tipo: 'SISTEMA',
  sistema: { accion, actor, objetivos, nombre },
})

const grupo = { nombre: 'Previa', tieneFoto: false, fotoVersion: null, cantidadMiembros: 4, avatares: [], soyAdmin: false }
const conversacion = { id: 'g1', tipo: 'GRUPO', usuario: null, grupo, soloLectura: false }

function Ruta() {
  return <p data-testid="ruta">{useLocation().pathname}</p>
}

let hook
beforeEach(() => {
  chatService.miembros.mockReset().mockResolvedValue([])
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
    vistoPor: null,
    escribiendo: [],
    grupo,
    avisarEscribiendo: vi.fn(),
    avisarActividad: vi.fn(),
    eliminar: vi.fn().mockResolvedValue(undefined),
    ahoraServidor: () => Date.parse('2026-11-22T12:03:00Z'),
  }
  useMensajes.mockImplementation(() => hook)
})

const renderHilo = (props = {}) =>
  render(
    <MemoryRouter initialEntries={['/mensajes/g1']}>
      <ToastProvider>
        <ConfirmarProvider>
          <Routes>
            <Route
              path="*"
              element={
                <>
                  <HiloMensajes conversacion={conversacion} usuarioId="yo" {...props} />
                  <Ruta />
                </>
              }
            />
          </Routes>
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )

describe('HiloMensajes en un grupo', () => {
  it('la cabecera muestra el nombre y la cantidad, y abre la hoja de integrantes', async () => {
    const user = userEvent.setup()
    renderHilo()
    expect(screen.getByText('4 personas')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ver integrantes del grupo/ }))
    expect(await screen.findByRole('dialog', { name: 'Integrantes' })).toBeInTheDocument()
    expect(chatService.miembros).toHaveBeenCalledWith('g1', expect.anything())
  })

  it('usa el grupo más reciente del hook (nombre y cantidad actualizados)', () => {
    hook.grupo = { ...grupo, nombre: 'Cumple Lu', cantidadMiembros: 7 }
    renderHilo()
    expect(screen.getByText('7 personas')).toBeInTheDocument()
    expect(screen.getByText('Cumple Lu')).toBeInTheDocument()
  })

  it('el nombre del autor aparece solo en el primer mensaje de cada racha', () => {
    hook.mensajes = [msg('1', 'b', 'Beto', 'uno'), msg('2', 'b', 'Beto', 'dos'), msg('3', 'b', 'Beto', 'tres'), msg('4', 'c', 'Cris', 'cuatro')]
    renderHilo()
    expect(screen.getAllByText('Beto')).toHaveLength(1)
    expect(screen.getAllByText('Cris')).toHaveLength(1)
    expect(screen.getByText('tres')).toBeInTheDocument()
  })

  it('mis mensajes no llevan nombre de autor', () => {
    hook.mensajes = [msg('1', 'yo', 'Yo', 'mío')]
    renderHilo()
    expect(screen.queryByText('Yo')).toBeNull()
  })

  it('un mensaje de sistema va centrado como texto, sin menú de acciones', () => {
    hook.mensajes = [sistema('1', 'AGREGADO', persona('a', 'Ana'), [persona('j', 'Juan')]), msg('2', 'b', 'Beto', 'hola')]
    renderHilo()
    const aviso = screen.getByText('Ana agregó a Juan')
    expect(aviso.closest('.chat-sistema')).not.toBeNull()
    expect(within(aviso.closest('.chat-sistema')).queryByRole('button')).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Más opciones' })).toHaveLength(1)
  })

  it('un mensaje de sistema corta la racha: el mismo autor vuelve a mostrar su nombre', () => {
    hook.mensajes = [msg('1', 'b', 'Beto', 'uno'), sistema('2', 'SALIO', persona('c', 'Cris'), [persona('c', 'Cris')]), msg('3', 'b', 'Beto', 'dos')]
    renderHilo()
    expect(screen.getAllByText('Beto')).toHaveLength(2)
  })

  it('"Visto por n" va bajo mi último mensaje cuando n es mayor a 0', () => {
    hook.mensajes = [msg('1', 'yo', 'Yo', 'a'), msg('2', 'yo', 'Yo', 'b')]
    hook.vistoPor = { mensajeId: '2', cantidad: 3 }
    renderHilo()
    expect(screen.getByText('Visto por 3')).toBeInTheDocument()
    expect(screen.queryByText('Visto')).toBeNull()
  })

  it('sin lectores no hay "Visto por"', () => {
    hook.mensajes = [msg('1', 'yo', 'Yo', 'a')]
    hook.vistoPor = { mensajeId: '1', cantidad: 0 }
    renderHilo()
    expect(screen.queryByText(/Visto por/)).toBeNull()
  })

  it('el indicador nombra a quienes escriben', () => {
    hook.mensajes = [msg('1', 'b', 'Beto', 'hola')]
    hook.escribiendo = [{ id: 'b', nombre: 'Beto' }, { id: 'c', nombre: 'Cris' }]
    renderHilo()
    expect(screen.getAllByText('Beto y Cris están escribiendo…').length).toBeGreaterThan(0)
    hook.escribiendo = [{ id: 'b', nombre: 'Beto' }, { id: 'c', nombre: 'Cris' }, { id: 'd', nombre: 'Dani' }]
    renderHilo()
    expect(screen.getAllByText('Varias personas están escribiendo…').length).toBeGreaterThan(0)
  })

  it('el texto se muestra como texto, sin enlazar', () => {
    hook.mensajes = [msg('1', 'b', 'Beto', 'mirá https://ejemplo.com <b>x</b>')]
    renderHilo()
    expect(screen.getByText('mirá https://ejemplo.com <b>x</b>')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /ejemplo/ })).toBeNull()
  })

  it('el compositor está disponible y el aviso de solo amigos no aparece', () => {
    renderHilo()
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    expect(screen.queryByText(/Solo podés escribirle a tus amigos/)).toBeNull()
  })

  it('si el grupo ya no está disponible (404) vuelve a /mensajes', () => {
    hook.error = Object.assign(new Error('no'), { status: 404 })
    renderHilo()
    expect(screen.getByTestId('ruta')).toHaveTextContent('/mensajes')
    expect(screen.getByTestId('ruta').textContent).toBe('/mensajes')
  })

  it('"Eliminar para todos" en un grupo habla de todo el grupo', async () => {
    const user = userEvent.setup()
    hook.mensajes = [{ ...msg('1', 'yo', 'Yo', 'borrame'), creado: new Date(Date.parse('2026-11-22T12:02:00Z')).toISOString(), borrableHasta: '2026-11-22T12:07:00Z' }]
    renderHilo()
    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Eliminar para todos' }))
    expect(await screen.findByText('Se va a borrar para todas las personas del grupo.')).toBeInTheDocument()
  })
})
