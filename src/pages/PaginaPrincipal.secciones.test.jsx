import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ listarLugares: vi.fn() }))
vi.mock('../services/inicioService', () => ({ secciones: vi.fn() }))
vi.mock('../services/asistenciaService', () => ({ AsistenciaService: { amigosVanInicio: vi.fn() } }))
vi.mock('../services/gustosService', () => ({ listarRecomendaciones: vi.fn().mockResolvedValue({ contenido: [] }), GustosService: {} }))
vi.mock('../hooks/useChatbotScript', () => ({ useChatbotScript: vi.fn() }))

let autenticado = false
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1', cantidadSeguidos: 5 } : null }),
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
import { secciones } from '../services/inicioService'
import { AsistenciaService } from '../services/asistenciaService'
import PaginaPrincipal from './PaginaPrincipal'

const pagina = (items) => ({ contenido: items, pagina: 0, tamanio: 10, totalElementos: items.length, totalPaginas: 1 })
const evento = (id, titulo) => ({ id, titulo, fechaEvento: '2026-12-05T22:00:00', horaEvento: '22:00', imagenPortada: '', likes: 1, lugarNombre: 'Sala', precioMinimo: 0 })
const seccion = (id, titulo, presentacion, extra = {}) => ({
  id, titulo, subtitulo: `${titulo} sub`, presentacion, verTodo: null,
  eventos: presentacion === 'LUGARES' ? null : [evento(`${id}-1`, `${titulo} uno`), evento(`${id}-2`, `${titulo} dos`)],
  lugares: presentacion === 'LUGARES' ? [{ id: 'l1', nombre: 'Bodega X', tipo: 'BODEGA', logo: '/img/b.jpg', verificado: true, video: null }] : null,
  ...extra,
})

const CATALOGO_DEGUSTACION = [
  seccion('d1', 'Este finde', 'AGENDA'),
  seccion('d2', 'Catas de vino esta semana', 'BLOQUES'),
  seccion('d3', 'Bodegas para descubrir', 'LUGARES'),
  seccion('d4', 'Cervezas y maridajes', 'CARRUSEL'),
]

function montar(url = '/') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <PaginaPrincipal />
    </MemoryRouter>
  )
}

const titulosH2 = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

beforeEach(() => {
  autenticado = false
  buscarEventos.mockReset().mockResolvedValue(pagina([evento('e1', 'Evento')]))
  listarLugares.mockReset().mockResolvedValue(pagina([{ id: 'lg1', nombre: 'Nikki Club', tipo: 'BOLICHE', logo: '/img/n.jpg' }]))
  secciones.mockReset().mockResolvedValue({ tipoLugar: 'DEGUSTACION', secciones: CATALOGO_DEGUSTACION })
  AsistenciaService.amigosVanInicio.mockReset().mockResolvedValue(pagina([]))
})

describe('PaginaPrincipal: secciones por categoría', () => {
  it('pide las secciones una sola vez con el tipo y las intercala con las fijas (sin sesión)', async () => {
    montar('/?tipoLugar=DEGUSTACION')
    await screen.findByRole('heading', { level: 2, name: 'Cervezas y maridajes' })
    expect(secciones).toHaveBeenCalledTimes(1)
    expect(secciones.mock.calls[0][0]).toEqual({ tipoLugar: 'DEGUSTACION', localidad: undefined })
    // Destacados, c1, Recomendados, c2, (sin amigos), c3, c4, Más likeados; sin "Lugares populares" en una categoría
    expect(titulosH2()).toEqual([
      'Destacados', 'Este finde', 'Recomendados', 'Catas de vino esta semana',
      'Bodegas para descubrir', 'Cervezas y maridajes', 'Los más likeados',
    ])
  })

  it('con sesión suma "Algunos de tus amigos irán" entre la segunda y la tercera de categoría', async () => {
    autenticado = true
    montar('/?tipoLugar=DEGUSTACION')
    await screen.findByRole('heading', { level: 2, name: 'Cervezas y maridajes' })
    expect(titulosH2()).toEqual([
      'Destacados', 'Este finde', 'Recomendados', 'Catas de vino esta semana',
      'Algunos de tus amigos irán', 'Bodegas para descubrir', 'Cervezas y maridajes', 'Los más likeados',
    ])
  })

  it('cambia la presentación de la de categoría si chocaría con la contigua (sin sesión)', async () => {
    secciones.mockResolvedValue({
      tipoLugar: 'CINE',
      secciones: [seccion('c1', 'Funciones de hoy', 'AGENDA'), seccion('c2', 'Cine accesible', 'BLOQUES')],
    })
    const { container } = montar('/?tipoLugar=CINE')
    await screen.findByRole('heading', { level: 2, name: 'Cine accesible' })
    // c2 (BLOQUES) queda pegada a "Más likeados" (BLOQUES): pasa a AGENDA
    const seccionAccesible = screen.getByRole('heading', { level: 2, name: 'Cine accesible' }).closest('section')
    expect(seccionAccesible.querySelector('ul.ui-agenda')).toBeInTheDocument()
    expect(seccionAccesible.querySelector('.ui-bloques')).toBeNull()
    expect(container.querySelectorAll('ul.ui-agenda').length).toBe(2)
  })

  it('en "Todo" no hay tipo en la llamada y se muestra "Lugares populares" al final', async () => {
    secciones.mockResolvedValue({ secciones: [seccion('t1', 'Este finde', 'AGENDA'), seccion('t2', 'Gratis o casi', 'BLOQUES')] })
    montar('/')
    await screen.findByRole('heading', { level: 2, name: 'Lugares populares' })
    expect(secciones.mock.calls[0][0].tipoLugar).toBeUndefined()
    expect(titulosH2().slice(-2)).toEqual(['Los más likeados', 'Lugares populares'])
    expect(listarLugares).toHaveBeenCalledWith({ size: 12, orden: 'actividad' })
  })

  it('con una categoría elegida "Lugares populares" no aparece (lo reemplaza su sección de lugares)', async () => {
    montar('/?tipoLugar=DEGUSTACION')
    await screen.findByRole('heading', { level: 2, name: 'Bodegas para descubrir' })
    expect(screen.queryByRole('heading', { level: 2, name: 'Lugares populares' })).not.toBeInTheDocument()
  })

  it('con filtros extra (género, fechas o precio) no llama a las secciones ni las muestra', async () => {
    montar('/?tipoLugar=DEGUSTACION&genero=vinos')
    await screen.findByRole('heading', { level: 2, name: 'Destacados' })
    await waitFor(() => expect(buscarEventos).toHaveBeenCalled())
    expect(secciones).not.toHaveBeenCalled()
    expect(screen.queryByRole('heading', { level: 2, name: 'Este finde' })).not.toBeInTheDocument()
  })

  it('pasa la localidad elegida y muestra un único esqueleto mientras carga', async () => {
    let resolver
    secciones.mockReturnValue(new Promise((r) => { resolver = r }))
    montar('/?tipoLugar=BAR&localidad=MAIPU')
    expect(await screen.findAllByRole('status', { name: 'Cargando secciones…' })).toHaveLength(1)
    expect(secciones.mock.calls[0][0]).toEqual({ tipoLugar: 'BAR', localidad: 'MAIPU' })
    resolver({ tipoLugar: 'BAR', secciones: [seccion('b1', 'Bares para conocer', 'LUGARES')] })
    await screen.findByRole('heading', { level: 2, name: 'Bares para conocer' })
    expect(screen.queryByRole('status', { name: 'Cargando secciones…' })).not.toBeInTheDocument()
  })

  it('si la API de secciones falla la página sigue con sus secciones fijas', async () => {
    secciones.mockRejectedValue(new Error('caído'))
    montar('/?tipoLugar=BAR')
    await waitFor(() => expect(screen.queryByRole('status', { name: 'Cargando secciones…' })).not.toBeInTheDocument())
    expect(titulosH2()).toEqual(['Destacados', 'Recomendados', 'Los más likeados'])
  })
})
