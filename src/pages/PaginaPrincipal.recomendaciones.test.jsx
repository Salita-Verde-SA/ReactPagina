import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ listarLugares: vi.fn() }))
vi.mock('../services/asistenciaService', () => ({ AsistenciaService: { amigosVanInicio: vi.fn() } }))
vi.mock('../services/gustosService', () => ({ listarRecomendaciones: vi.fn(), GustosService: {} }))
vi.mock('../hooks/useChatbotScript', () => ({ useChatbotScript: vi.fn() }))

let autenticado = false
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1', cantidadSeguidos: 3 } : null }),
}))
vi.mock('../context/LocalidadContext', () => ({
  useLocalidad: () => ({
    localidadSeleccionada: 'CAPITAL',
    localidadActual: { id: 'CAPITAL', nombre: 'Capital' },
    localidades: [{ id: 'CAPITAL', nombre: 'Capital' }],
    cambiarLocalidad: vi.fn(),
  }),
}))

import { buscarEventos } from '../services/eventosService'
import { listarLugares } from '../services/lugaresService'
import { AsistenciaService } from '../services/asistenciaService'
import { listarRecomendaciones } from '../services/gustosService'
import PaginaPrincipal from './PaginaPrincipal'

const pagina = (items) => ({ contenido: items, pagina: 0, tamanio: 10, totalElementos: items.length, totalPaginas: 1 })
const evento = (id, titulo) => ({ id, titulo, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', likes: 3, lugarNombre: 'Sala Uno' })

beforeEach(() => {
  autenticado = false
  buscarEventos.mockReset().mockImplementation(async (f) => (f.localidad ? pagina([evento('r1', 'Placeholder Uno')]) : pagina([evento('d1', 'Destacado Uno')])))
  listarLugares.mockReset().mockResolvedValue(pagina([]))
  AsistenciaService.amigosVanInicio.mockReset().mockResolvedValue(pagina([]))
  listarRecomendaciones.mockReset()
})

const renderPagina = () => render(<MemoryRouter><PaginaPrincipal /></MemoryRouter>)

describe('PaginaPrincipal: Recomendados con sesión', () => {
  it('usa /recomendaciones y muestra hasta dos motivos por tarjeta', async () => {
    autenticado = true
    listarRecomendaciones.mockResolvedValue(pagina([
      { publicacion: evento('x1', 'Fiesta Recomendada'), motivos: [{ codigo: 'AMIGOS', texto: '2 amigos van' }, { codigo: 'GENERO', texto: 'Te gusta el techno' }] },
    ]))
    renderPagina()
    expect(await screen.findByRole('link', { name: /Fiesta Recomendada/ })).toHaveAttribute('href', '/evento/x1')
    expect(screen.getByText('2 amigos van')).toBeInTheDocument()
    expect(screen.getByText('Te gusta el techno')).toBeInTheDocument()
    expect(listarRecomendaciones).toHaveBeenCalledWith({ page: 0, size: 10 }, expect.anything())
    expect(screen.queryByText('Placeholder Uno')).not.toBeInTheDocument()
  })

  it('si viene vacío vuelve al listado por localidad', async () => {
    autenticado = true
    listarRecomendaciones.mockResolvedValue(pagina([]))
    renderPagina()
    expect(await screen.findByRole('link', { name: /Placeholder Uno/ })).toBeInTheDocument()
  })

  it('si falla la petición también cae al listado por localidad', async () => {
    autenticado = true
    listarRecomendaciones.mockRejectedValue(new Error('x'))
    renderPagina()
    expect(await screen.findByRole('link', { name: /Placeholder Uno/ })).toBeInTheDocument()
  })
})

describe('PaginaPrincipal: Recomendados sin sesión', () => {
  it('no llama a /recomendaciones y conserva el listado por localidad', async () => {
    renderPagina()
    expect(await screen.findByRole('link', { name: /Placeholder Uno/ })).toBeInTheDocument()
    expect(listarRecomendaciones).not.toHaveBeenCalled()
  })
})
