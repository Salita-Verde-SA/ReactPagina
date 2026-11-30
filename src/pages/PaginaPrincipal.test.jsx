import { lugaresData } from '../utils/catalogos'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ listarLugares: vi.fn() }))
vi.mock('../services/asistenciaService', () => ({ AsistenciaService: { amigosVanInicio: vi.fn() } }))
vi.mock('../services/gustosService', () => ({ listarRecomendaciones: vi.fn().mockResolvedValue({ contenido: [] }), GustosService: {} }))
vi.mock('../hooks/useChatbotScript', () => ({ useChatbotScript: vi.fn() }))

let autenticado = false
let cantidadSeguidos = 5
let localidadId = 'CAPITAL'
const cambiarLocalidad = vi.fn()
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1', cantidadSeguidos } : null }),
}))
vi.mock('../hooks/useLocalidad', () => ({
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
import { AsistenciaService } from '../services/asistenciaService'
import PaginaPrincipal from './PaginaPrincipal'
import { RailDerechoProvider } from '../context/RailDerechoContext'
import { rangoHoy } from '../utils/fechasFiltro'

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
  AsistenciaService.amigosVanInicio.mockReset().mockResolvedValue(pagina([]))
  autenticado = false
  cantidadSeguidos = 5
  localidadId = 'CAPITAL'
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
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
    await screen.findAllByText(/Destacado Uno/)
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
    expect(within(barraTipos()).getAllByRole('button')).toHaveLength(lugaresData.length + 1)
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
    const mensajes = await screen.findAllByText(/Hoy está tranqui por acá/)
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
  const tarjeta = (n) => ({ id: `u${n}`, username: `amigo${n}`, nombre: `Amigo${n}`, apellido: 'X', fotoPerfil: '', privada: false })

  it('anónimo: la sección no se muestra y no se llama a la API de amigos', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    expect(seccionAmigos()).toBeUndefined()
    expect(AsistenciaService.amigosVanInicio).not.toHaveBeenCalled()
  })

  it('autenticado con amigos yendo: tarjetas de la API con avatares y total, sin datos de demo', async () => {
    autenticado = true
    respuestaPorOrden()
    AsistenciaService.amigosVanInicio.mockResolvedValue(pagina([
      { publicacion: evento('a1', 'Fiesta Amiga'), amigos: [tarjeta(1), tarjeta(2)], cantidad: 2 },
    ]))
    const { container } = renderPagina()
    await screen.findByText(/Destacado Uno/)
    const seccion = seccionAmigos()
    expect(await within(seccion).findByText('Fiesta Amiga')).toBeInTheDocument()
    expect(within(seccion).getByRole('link', { name: /Fiesta Amiga/ })).toHaveAttribute('href', '/evento/a1')
    expect(seccion.querySelectorAll('.Amigos-que-asistiran .ui-avatar')).toHaveLength(2)
    expect(container.innerHTML).not.toMatch(/pravatar|data-demo/)
    // Los planes de amigos no se filtran por la localidad actual: interesan aunque sean en otra localidad
    const [params] = AsistenciaService.amigosVanInicio.mock.calls.at(-1)
    expect(params).not.toHaveProperty('localidad')
  })

  it('muestra "+N" cuando van más amigos que los avatares de la tarjeta', async () => {
    autenticado = true
    respuestaPorOrden()
    AsistenciaService.amigosVanInicio.mockResolvedValue(pagina([
      { publicacion: evento('a1', 'Fiesta Amiga'), amigos: [tarjeta(1), tarjeta(2), tarjeta(3), tarjeta(4)], cantidad: 7 },
    ]))
    renderPagina()
    const seccion = (await screen.findByText('Fiesta Amiga')).closest('section')
    expect(within(seccion).getByText('+3')).toBeInTheDocument()
  })

  it('con amigos pero ninguno yendo: copy simple y sin avatares', async () => {
    autenticado = true
    respuestaPorOrden()
    AsistenciaService.amigosVanInicio.mockResolvedValue(pagina([]))
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    const seccion = seccionAmigos()
    expect(await within(seccion).findByText('Cuando tus amigos marquen a dónde van, lo vas a ver acá.')).toBeInTheDocument()
    expect(seccion.querySelector('img')).toBeNull()
  })

  it('sin seguir a nadie: invita a buscar amigos', async () => {
    autenticado = true
    cantidadSeguidos = 0
    respuestaPorOrden()
    AsistenciaService.amigosVanInicio.mockResolvedValue(pagina([]))
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    const seccion = seccionAmigos()
    expect(await within(seccion).findByText('Todavía no seguís a nadie. La noche es mejor acompañado.')).toBeInTheDocument()
    expect(within(seccion).getByRole('link', { name: 'Buscar amigos' })).toHaveAttribute('href', '/amigos')
  })

  it('un error de la API no rompe el inicio y ofrece reintentar', async () => {
    autenticado = true
    respuestaPorOrden()
    AsistenciaService.amigosVanInicio.mockRejectedValueOnce(new Error('x'))
    AsistenciaService.amigosVanInicio.mockResolvedValue(pagina([]))
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    const seccion = seccionAmigos()
    await userEvent.click(await within(seccion).findByRole('button', { name: 'Reintentar' }))
    expect(await within(seccion).findByText(/Cuando tus amigos marquen/)).toBeInTheDocument()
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
    await userEvent.click(screen.getByRole('option', { name: 'Maipú' }))
    expect(cambiarLocalidad).toHaveBeenCalledWith('MAIPU')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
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

  it('por debajo de 1024 px los filtros son la fila de chips bajo el header', async () => {
    respuestaPorOrden()
    const { rail, container } = renderConRail(900)
    await screen.findByText(/Destacado Uno/)
    expect(container.querySelector('.ui-filtros-chips')).not.toBeNull()
    expect(container.querySelector('.ui-filtros')).toBeNull()
    expect(within(rail).queryByRole('group')).toBeNull()
    rail.remove()
  })
})

describe('PaginaPrincipal: barra de chips y hoja de filtros (< 1024 px)', () => {
  const anchoOriginal = window.innerWidth
  afterEach(() => {
    window.innerWidth = anchoOriginal
    window.scrollY = 0
    document.body.style.overflow = ''
  })

  function Ubicacion() {
    const { pathname, search } = useLocation()
    return <output data-testid="ubicacion">{pathname + search}</output>
  }

  function renderMovil(ruta = '/') {
    window.innerWidth = 390
    return render(
      <MemoryRouter initialEntries={[ruta]}>
        <PaginaPrincipal />
        <Ubicacion />
      </MemoryRouter>
    )
  }

  const fila = () => document.querySelector('.ui-filtros-chips')
  const url = () => screen.getByTestId('ubicacion').textContent

  it('muestra una sola fila de chips: Filtros, Hoy, Este finde y las categorías', async () => {
    respuestaPorOrden()
    renderMovil()
    await screen.findByText(/Destacado Uno/)
    expect(fila()).not.toBeNull()
    expect(document.querySelector('.ui-filtros')).toBeNull()
    const botonFiltros = within(fila()).getByRole('button', { name: /^Filtros/ })
    expect(botonFiltros).toHaveAttribute('aria-expanded', 'false')
    expect(within(fila()).getByRole('button', { name: 'Hoy' })).toBeInTheDocument()
    expect(within(fila()).getByRole('button', { name: 'Este finde' })).toBeInTheDocument()
    const categorias = within(fila()).getByRole('group', { name: 'Filtrar por tipo de lugar' })
    expect(within(categorias).getByRole('button', { name: 'Bares' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('elegir una categoría la guarda en la URL y filtra las consultas; tocarla de nuevo la quita', async () => {
    respuestaPorOrden()
    renderMovil()
    await screen.findByText(/Destacado Uno/)
    buscarEventos.mockClear()
    await userEvent.click(within(fila()).getByRole('button', { name: 'Bares' }))
    expect(url()).toBe('/?tipoLugar=BAR')
    expect(within(fila()).getByRole('button', { name: 'Bares' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(ultimasLlamadas().every((f) => f.tipoLugar === 'BAR')).toBe(true))
    await userEvent.click(within(fila()).getByRole('button', { name: 'Bares' }))
    expect(url()).toBe('/')
  })

  it('"Hoy" aplica el rango de hoy en la URL y en las consultas, y suma 1 al contador del botón Filtros', async () => {
    respuestaPorOrden()
    renderMovil()
    await screen.findByText(/Destacado Uno/)
    buscarEventos.mockClear()
    await userEvent.click(within(fila()).getByRole('button', { name: 'Hoy' }))
    const { desde, hasta } = rangoHoy()
    expect(url()).toBe(`/?desde=${desde}&hasta=${hasta}`)
    expect(within(fila()).getByRole('button', { name: 'Hoy' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(fila()).getByRole('button', { name: /^Filtros/ })).toHaveTextContent('1')
    await waitFor(() => expect(ultimasLlamadas().every((f) => f.desde === desde && f.hasta === hasta)).toBe(true))
  })

  it('al recargar con filtros en la URL se restauran (chips, consultas y contador)', async () => {
    respuestaPorOrden()
    renderMovil('/?tipoLugar=BOLICHE&genero=techno&precioMax=3000')
    await waitFor(() => expect(ultimasLlamadas().length).toBeGreaterThan(0))
    expect(within(fila()).getByRole('button', { name: 'Boliches' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(fila()).getByRole('button', { name: /^Filtros/ })).toHaveTextContent('3')
    expect(ultimasLlamadas()).toContainEqual({ tipoLugar: 'BOLICHE', genero: 'techno', precioMax: '3000', orden: 'fecha', size: 10 })
  })

  it('"Filtros" abre la hoja, aplicar actualiza la URL y el foco vuelve al botón', async () => {
    respuestaPorOrden()
    renderMovil()
    await screen.findByText(/Destacado Uno/)
    const boton = within(fila()).getByRole('button', { name: /^Filtros/ })
    await userEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    const hoja = screen.getByRole('dialog', { name: 'Filtros' })
    await userEvent.click(within(hoja).getByRole('button', { name: 'Festivales' }))
    await userEvent.click(within(hoja).getByRole('button', { name: /^Ver / }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(url()).toBe('/?tipoLugar=FESTIVAL')
    expect(boton).toHaveFocus()
    expect(boton).toHaveAttribute('aria-expanded', 'false')
  })

  it('el botón flotante (celular) abre la hoja de filtros y el foco vuelve a él', async () => {
    respuestaPorOrden()
    renderMovil()
    await screen.findByText(/Destacado Uno/)
    const fab = document.querySelector('.ui-fab')
    expect(fab).not.toBeNull()
    await userEvent.click(fab)
    const hoja = screen.getByRole('dialog', { name: 'Filtros' })
    expect(fab).toHaveClass('ui-fab--oculto')
    await userEvent.click(within(hoja).getByRole('button', { name: 'Bares' }))
    await userEvent.click(within(hoja).getByRole('button', { name: /^Ver / }))
    expect(url()).toBe('/?tipoLugar=BAR')
    expect(fab).not.toHaveClass('ui-fab--oculto')
    expect(fab).toHaveFocus()
    expect(fab).toHaveTextContent('1')
  })

  it('la fila se oculta al bajar el scroll y reaparece al subir', async () => {
    respuestaPorOrden()
    renderMovil()
    await screen.findByText(/Destacado Uno/)
    expect(fila()).not.toHaveClass('ui-filtros-chips--oculta')
    window.scrollY = 200
    fireEvent.scroll(window)
    await waitFor(() => expect(fila()).toHaveClass('ui-filtros-chips--oculta'))
    window.scrollY = 120
    fireEvent.scroll(window)
    await waitFor(() => expect(fila()).not.toHaveClass('ui-filtros-chips--oculta'))
  })

  it('en el carril (>= 1024 px) hay accesos "Hoy" y "Este finde" arriba', async () => {
    window.innerWidth = 1400
    respuestaPorOrden()
    const rail = document.createElement('div')
    document.body.appendChild(rail)
    render(
      <MemoryRouter>
        <RailDerechoProvider elemento={rail}>
          <PaginaPrincipal />
        </RailDerechoProvider>
      </MemoryRouter>
    )
    await screen.findByText(/Destacado Uno/)
    expect(within(rail).getByRole('button', { name: 'Hoy' })).toBeInTheDocument()
    expect(within(rail).getByRole('button', { name: 'Este finde' })).toBeInTheDocument()
    rail.remove()
  })
})
