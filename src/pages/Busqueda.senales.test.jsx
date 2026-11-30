import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))
vi.mock('../services/busquedaService', () => ({ buscarTodo: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ listarLugares: vi.fn() }))
vi.mock('../services/UserService', () => ({ UserService: { buscar: vi.fn() } }))
vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../hooks/useLocalidad', () => {
  const localidades = [
    { id: 'CAPITAL', nombre: 'Capital' },
    { id: 'MAIPU', nombre: 'Maipú' },
  ]
  return {
    LOCALIDADES: localidades,
    useLocalidad: () => ({ localidadSeleccionada: 'CAPITAL', localidadActual: localidades[0], localidades }),
  }
})
vi.mock('../utils/localidades', () => {
  const localidades = [
    { id: 'CAPITAL', nombre: 'Capital' },
    { id: 'MAIPU', nombre: 'Maipú' },
  ]
  return {
    LOCALIDADES: localidades,
    useLocalidad: () => ({ localidadSeleccionada: 'CAPITAL', localidadActual: localidades[0], localidades }),
  }
})
const registrar = vi.fn(() => true)
vi.mock('../services/senalesService', async () => {
  const real = await vi.importActual('../services/senalesService')
  return { ...real, senalesService: { ...real.senalesService, registrar: (...a) => registrar(...a) } }
})

import { buscarEventos } from '../services/eventosService'
import { buscarTodo } from '../services/busquedaService'
import { listarLugares } from '../services/lugaresService'
import { UserService } from '../services/UserService'
import { useAuth } from '../hooks/useAuth'
import Busqueda from './Busqueda'
import { BusquedaProvider } from '../context/BusquedaContext'

const evento = (id) => ({ id, titulo: `Evento ${id}`, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', likes: 1 })

function renderBusqueda(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <BusquedaProvider>
        <Busqueda />
      </BusquedaProvider>
    </MemoryRouter>
  )
}

const enviadas = () => registrar.mock.calls.map(([s]) => s).filter(Boolean)

beforeEach(() => {
  registrar.mockClear()
  buscarEventos.mockReset().mockResolvedValue({ contenido: [evento('a')], pagina: 0, tamanio: 12, totalElementos: 1, totalPaginas: 1 })
  buscarTodo.mockReset().mockResolvedValue({ eventos: [], lugares: [], personas: [] })
  listarLugares.mockReset().mockResolvedValue({ contenido: [], pagina: 0, totalPaginas: 1 })
  UserService.buscar.mockReset().mockResolvedValue({ contenido: [], pagina: 0, totalPaginas: 1 })
  useAuth.mockReturnValue({ autenticado: true })
})

describe('Busqueda: señales de comportamiento', () => {
  it('registra la búsqueda de eventos con 3 o más caracteres', async () => {
    renderBusqueda('/buscar?q=techno&tipo=eventos')
    await screen.findByText(/Evento a/)
    expect(enviadas()).toContainEqual({ tipo: 'BUSQUEDA', termino: 'techno' })
  })

  it('en la pestaña todo también', async () => {
    renderBusqueda('/buscar?q=fiesta%20techno')
    await waitFor(() => expect(enviadas()).toContainEqual({ tipo: 'BUSQUEDA', termino: 'fiesta techno' }))
  })

  it('con menos de 3 caracteres no registra nada', async () => {
    renderBusqueda('/buscar?q=ab&tipo=eventos')
    await screen.findByText(/Evento a/)
    expect(enviadas().filter((s) => s.tipo === 'BUSQUEDA')).toHaveLength(0)
  })

  it('nunca registra lo que se busca en la pestaña personas, ni al pasar luego a otra pestaña', async () => {
    const user = userEvent.setup()
    renderBusqueda('/buscar?q=juan%20perez&tipo=personas')
    await screen.findByRole('tab', { name: /Personas/ }).catch(() => null)
    expect(enviadas().filter((s) => s.tipo === 'BUSQUEDA')).toHaveLength(0)
    const pestana = screen.queryByRole('radio', { name: 'Eventos' }) ?? screen.queryByRole('tab', { name: 'Eventos' }) ?? screen.queryByRole('button', { name: 'Eventos' })
    if (pestana) await user.click(pestana)
    expect(enviadas().filter((s) => s.tipo === 'BUSQUEDA')).toHaveLength(0)
  })

  it('no repite la señal si solo cambia la pestaña con el mismo texto', async () => {
    const user = userEvent.setup()
    renderBusqueda('/buscar?q=techno&tipo=eventos')
    await screen.findByText(/Evento a/)
    const pestana = screen.queryByRole('radio', { name: 'Todo' }) ?? screen.queryByRole('tab', { name: 'Todo' }) ?? screen.queryByRole('button', { name: 'Todo' })
    if (pestana) await user.click(pestana)
    expect(enviadas().filter((s) => s.tipo === 'BUSQUEDA')).toHaveLength(1)
  })

  it('sin texto la grilla muestra cada tarjeta sin menú de opciones (la búsqueda muestra todo)', async () => {
    renderBusqueda('/buscar')
    await screen.findByText(/Evento a/)
    expect(screen.queryByRole('button', { name: 'Más opciones' })).not.toBeInTheDocument()
  })
})
