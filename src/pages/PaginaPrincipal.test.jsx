import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ listarLugares: vi.fn() }))
vi.mock('../hooks/useChatbotScript', () => ({ useChatbotScript: vi.fn() }))

let autenticado = false
let localidadId = 'CAPITAL'
const cambiarLocalidad = vi.fn()
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1' } : null }),
}))
vi.mock('../context/LocalidadContext', () => ({
  useLocalidad: () => ({
    localidadSeleccionada: localidadId,
    localidadActual: { id: localidadId, nombre: localidadId === 'MAIPU' ? 'Maipú' : 'Capital' },
    localidades: [
      { id: 'CAPITAL', nombre: 'Capital' },
      { id: 'MAIPU', nombre: 'Maipú' },
    ],
    cambiarLocalidad,
  }),
}))

import { buscarEventos } from '../services/eventosService'
import { listarLugares } from '../services/lugaresService'
import PaginaPrincipal from './PaginaPrincipal'
import { RailDerechoProvider } from '../context/RailDerechoContext'

const pagina = (items) => ({ contenido: items, pagina: 0, tamanio: 10, totalElementos: items.length, totalPaginas: 1 })
const evento = (id, titulo, extra = {}) => ({ id, titulo, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', likes: 3, lugarNombre: 'Sala Uno', ...extra })
const PAGINA_VACIA = pagina([])

function respuestaPorOrden() {
  buscarEventos.mockImplementation(async (filtros) => {
    if (filtros.orden === 'likes') return pagina([evento('l1', 'Likeado Uno', { likes: 99 })])
    if (filtros.localidad) return pagina([evento('r1', 'Recomendado Uno')])
    return pagina([evento('d1', 'Destacado Uno')])
  })
}

function renderPagina() {
  return render(
    <MemoryRouter>
      <PaginaPrincipal />
    </MemoryRouter>
  )
}

const ultimasLlamadas = () => buscarEventos.mock.calls.map(([filtros]) => filtros)
const barraTipos = () => screen.getByRole('group', { name: 'Filtrar por tipo de lugar' })

beforeEach(() => {
  buscarEventos.mockReset()
  cambiarLocalidad.mockReset()
  listarLugares.mockReset()
  listarLugares.mockResolvedValue(pagina([{ id: 'lg1', nombre: 'Nikki Club', tipo: 'BOLICHE', logo: '/img/LugaresCont/BOLICHE.jpg' }]))
  autenticado = false
  localidadId = 'CAPITAL'
})

afterEach(() => {
  vi.useRealTimers()
})

describe('PaginaPrincipal: consultas (D11)', () => {
  it('hace las consultas de destacados, recomendados (con localidad) y más likeados', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    const llamadas = ultimasLlamadas()
    expect(llamadas).toHaveLength(3)
    expect(llamadas).toContainEqual({ orden: 'fecha', size: 10 })
    expect(llamadas).toContainEqual({ localidad: 'CAPITAL', orden: 'fecha', size: 10 })
    expect(llamadas).toContainEqual({ orden: 'likes', size: 8 })
  })

  it('Recomendados usa la localidad actual del contexto', async () => {
    localidadId = 'MAIPU'
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Recomendado Uno/)
    expect(ultimasLlamadas()).toContainEqual({ localidad: 'MAIPU', orden: 'fecha', size: 10 })
    expect(ultimasLlamadas().filter((f) => f.localidad)).toHaveLength(1)
  })

  it('muestra tarjetas enlazadas a /evento/:id en cada sección', async () => {
    respuestaPorOrden()
    renderPagina()
    const enlace = await screen.findByRole('link', { name: /Destacado Uno/ })
    expect(enlace).toHaveAttribute('href', '/evento/d1')
    expect(await screen.findByRole('link', { name: /Recomendado Uno/ })).toHaveAttribute('href', '/evento/r1')
    expect(await screen.findByRole('link', { name: /Likeado Uno/ })).toHaveAttribute('href', '/evento/l1')
  })

  it('destacados y más likeados van en bloques 2x2; recomendados en carrusel de tarjetas horizontales', async () => {
    respuestaPorOrden()
    const { container } = renderPagina()
    await screen.findByText(/Destacado Uno/)
    await screen.findByText(/Likeado Uno/)
    await screen.findByText(/Recomendado Uno/)
    expect(container.querySelectorAll('.ui-bloques .ui-evento--bloque')).toHaveLength(2)
    expect(container.querySelector('.ui-carrusel .ui-evento--horizontal')).not.toBeNull()
  })

  it('cada sección tiene su cabecera h2 y Destacados enlaza a /buscar', async () => {
    autenticado = true
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    for (const titulo of ['Destacados', 'Recomendados', 'Los más likeados', 'Algunos de tus amigos irán']) {
      expect(screen.getByRole('heading', { level: 2, name: titulo })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('link', { name: /mostrar todo/i })[0]).toHaveAttribute('href', '/buscar')
  })
})

describe('PaginaPrincipal: filtros del servidor', () => {
  it('"Todo" está activo por defecto y no hay fila de géneros ni barras laterales', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    expect(within(barraTipos()).getByRole('button', { name: 'Todo' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('group', { name: 'Filtrar por género' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Géneros' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Lugares' })).not.toBeInTheDocument()
  })

  it('hay un tile por cada tipo de lugar del catálogo', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    expect(within(barraTipos()).getAllByRole('button')).toHaveLength(17)
  })

  it('elegir "Boliches" agrega tipoLugar=BOLICHE, muestra los géneros y elegir uno agrega genero', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    buscarEventos.mockClear()
    await userEvent.click(within(barraTipos()).getByRole('button', { name: 'Boliches' }))
    expect(within(barraTipos()).getByRole('button', { name: 'Boliches' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(ultimasLlamadas().every((f) => f.tipoLugar === 'BOLICHE')).toBe(true))
    expect(ultimasLlamadas()).toHaveLength(3)

    buscarEventos.mockClear()
    const generos = screen.getByRole('group', { name: 'Filtrar por género' })
    await userEvent.click(within(generos).getByRole('button', { name: 'Techno' }))
    expect(within(generos).getByRole('button', { name: 'Techno' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(ultimasLlamadas().every((f) => f.tipoLugar === 'BOLICHE' && f.genero === 'techno')).toBe(true))
    expect(ultimasLlamadas()).toHaveLength(3)
  })

  it('"Todo" quita tipoLugar y genero y oculta la fila de géneros', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    await userEvent.click(within(barraTipos()).getByRole('button', { name: 'Boliches' }))
    await userEvent.click(within(screen.getByRole('group', { name: 'Filtrar por género' })).getByRole('button', { name: 'Techno' }))
    buscarEventos.mockClear()
    await userEvent.click(within(barraTipos()).getByRole('button', { name: 'Todo' }))
    await waitFor(() => expect(ultimasLlamadas()).toHaveLength(3))
    ultimasLlamadas().forEach((f) => {
      expect(f).not.toHaveProperty('tipoLugar')
      expect(f).not.toHaveProperty('genero')
    })
    expect(screen.queryByRole('group', { name: 'Filtrar por género' })).not.toBeInTheDocument()
  })
})

describe('PaginaPrincipal: estados', () => {
  it('muestra error con Reintentar y luego las tarjetas', async () => {
    let falla = true
    buscarEventos.mockImplementation(async (filtros) => {
      if (falla) throw new Error('Error 500 en la petición')
      return pagina([evento(filtros.orden === 'likes' ? 'l1' : 'x1', filtros.orden === 'likes' ? 'Likeado Uno' : 'Evento Uno')])
    })
    renderPagina()
    const botones = await screen.findAllByRole('button', { name: 'Reintentar' })
    expect(botones.length).toBeGreaterThan(0)
    falla = false
    await userEvent.click(botones[0])
    await waitFor(() => expect(screen.getAllByText(/Evento Uno/).length).toBeGreaterThan(0))
  })

  it('con filtros activos y página vacía muestra que no hay eventos para esos filtros', async () => {
    buscarEventos.mockResolvedValue(PAGINA_VACIA)
    renderPagina()
    await userEvent.click(within(barraTipos()).getByRole('button', { name: 'Boliches' }))
    const mensajes = await screen.findAllByText(/No hay eventos para los filtros seleccionados/)
    expect(mensajes.length).toBeGreaterThan(0)
  })

  it('sin filtros y página vacía muestra el vacío general', async () => {
    buscarEventos.mockResolvedValue(PAGINA_VACIA)
    renderPagina()
    const mensajes = await screen.findAllByText(/Todavía no hay eventos próximos/)
    expect(mensajes.length).toBeGreaterThan(0)
    expect(screen.queryByText(/para los filtros seleccionados/)).toBeNull()
  })

  it('muestra un indicador de carga mientras espera', () => {
    buscarEventos.mockReturnValue(new Promise(() => {}))
    renderPagina()
    expect(screen.getAllByText(/Cargando eventos/).length).toBeGreaterThan(0)
  })
})

describe('PaginaPrincipal: amigos', () => {
  const seccionAmigos = () => screen.queryByText('Algunos de tus amigos irán')?.closest('section')

  it('anónimo: la sección no se muestra', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    expect(seccionAmigos()).toBeUndefined()
  })

  it('autenticado: título y estado vacío sin avatares', async () => {
    autenticado = true
    respuestaPorOrden()
    const { container } = renderPagina()
    await screen.findByText(/Destacado Uno/)
    const seccion = seccionAmigos()
    expect(seccion).toBeTruthy()
    expect(within(seccion).getByText(/Cuando tus amigos confirmen que van a un evento/)).toBeInTheDocument()
    expect(seccion.querySelector('img')).toBeNull()
    expect(container.innerHTML).not.toMatch(/pravatar/)
  })
})

describe('PaginaPrincipal: lugares populares', () => {
  it('muestra los lugares como círculos enlazados a /lugar/:id', async () => {
    respuestaPorOrden()
    renderPagina()
    const enlace = await screen.findByRole('link', { name: /Nikki Club/ })
    expect(enlace).toHaveAttribute('href', '/lugar/lg1')
    expect(screen.getByRole('heading', { level: 2, name: 'Lugares populares' })).toBeInTheDocument()
  })

  it('si la consulta de lugares falla, la sección no se muestra y el resto funciona', async () => {
    listarLugares.mockRejectedValue(new Error('caído'))
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    expect(screen.queryByRole('heading', { name: 'Lugares populares' })).not.toBeInTheDocument()
  })
})

describe('PaginaPrincipal: banner', () => {
  it('muestra "Esta noche en {localidad}" con la fecha real de hoy y un botón que lleva a /buscar de hoy', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 20, 12, 0, 0))
    respuestaPorOrden()
    const { container } = renderPagina()
    const banner = container.querySelector('.ui-banner')
    expect(banner.querySelector('h1').textContent).toBe('Esta noche en Capital')
    expect(banner.textContent).toMatch(/viernes,? 20 de noviembre/i)
    const play = within(banner).getByRole('link', { name: /ver eventos de esta noche/i })
    expect(play).toHaveAttribute('href', '/buscar?localidad=CAPITAL&desde=2026-11-20&hasta=2026-11-20')
    await waitFor(() => expect(buscarEventos).toHaveBeenCalled())
  })

  it('cambia con otra fecha y localidad', async () => {
    localidadId = 'MAIPU'
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 25, 12, 0, 0))
    respuestaPorOrden()
    const { container } = renderPagina()
    const banner = container.querySelector('.ui-banner')
    expect(banner.querySelector('h1').textContent).toBe('Esta noche en Maipú')
    expect(banner.textContent).toMatch(/25 de diciembre/i)
    await waitFor(() => expect(buscarEventos).toHaveBeenCalled())
  })

  it('la localidad es un botón que abre el selector y cambiarla llama a cambiarLocalidad', async () => {
    respuestaPorOrden()
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: /cambiar localidad/i }))
    const selector = screen.getByRole('combobox', { name: /localidad/i })
    await userEvent.selectOptions(selector, 'MAIPU')
    expect(cambiarLocalidad).toHaveBeenCalledWith('MAIPU')
    expect(screen.queryByRole('combobox', { name: /localidad/i })).not.toBeInTheDocument()
    await waitFor(() => expect(buscarEventos).toHaveBeenCalled())
  })
})

describe('PaginaPrincipal: carril izquierdo de filtros (>= 1024 px)', () => {
  const anchoOriginal = window.innerWidth
  afterEach(() => {
    window.innerWidth = anchoOriginal
  })

  function renderConRail(ancho) {
    window.innerWidth = ancho
    const rail = document.createElement('div')
    document.body.appendChild(rail)
    const utils = render(
      <MemoryRouter>
        <RailDerechoProvider elemento={rail}>
          <PaginaPrincipal />
        </RailDerechoProvider>
      </MemoryRouter>
    )
    return { ...utils, rail }
  }

  it('a 1400 px los filtros viven en el carril lateral y no en la barra superior', async () => {
    respuestaPorOrden()
    const { rail, container } = renderConRail(1400)
    await screen.findByText(/Destacado Uno/)
    expect(within(rail).getByRole('group', { name: 'Filtrar por tipo de lugar' })).toBeInTheDocument()
    expect(container.querySelector('.ui-filtros')).toBeNull()
    await userEvent.click(within(rail).getByRole('button', { name: 'Boliches' }))
    expect(within(rail).getByRole('group', { name: 'Filtrar por género' })).toBeInTheDocument()
    rail.remove()
  })

  it('a 1100 px (1024-1279) los filtros también van en el carril (Tus planes se oculta)', async () => {
    respuestaPorOrden()
    const { rail, container } = renderConRail(1100)
    await screen.findByText(/Destacado Uno/)
    expect(container.querySelector('.ui-filtros')).toBeNull()
    expect(within(rail).getByRole('group', { name: 'Filtrar por tipo de lugar' })).toBeInTheDocument()
    rail.remove()
  })

  it('por debajo de 1024 px los filtros siguen en la barra horizontal superior', async () => {
    respuestaPorOrden()
    const { rail, container } = renderConRail(900)
    await screen.findByText(/Destacado Uno/)
    expect(container.querySelector('.ui-filtros')).not.toBeNull()
    expect(within(rail).queryByRole('group')).toBeNull()
    rail.remove()
  })
})
