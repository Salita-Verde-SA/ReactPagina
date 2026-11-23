import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

vi.mock('../services/api', () => ({
  construirUrl: (ruta) => `/api${ruta}`,
  ApiError: class ApiError extends Error {},
}))
vi.mock('../services/eventosService', () => ({ obtenerEvento: vi.fn(), buscarEventos: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ obtenerLugar: vi.fn(), proximosEventosDeLugar: vi.fn() }))
vi.mock('../services/asistenciaService', () => ({
  AsistenciaService: {
    mia: vi.fn(), marcar: vi.fn(), quitar: vi.fn(), ocultar: vi.fn(), amigosVan: vi.fn(),
    meGusta: vi.fn(), darMeGusta: vi.fn(), quitarMeGusta: vi.fn(),
  },
}))
vi.mock('border-beam', () => ({ BorderBeam: ({ children }) => <div>{children}</div> }))
vi.mock('../components/evento/HojaCompartir', () => ({ default: () => <div role="dialog" aria-label="Compartir este evento" /> }))

let autenticado = true
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1' } : null }),
}))

import { obtenerEvento, buscarEventos } from '../services/eventosService'
import { obtenerLugar, proximosEventosDeLugar } from '../services/lugaresService'
import { leer } from '../services/carritoLocal'
import { AsistenciaService } from '../services/asistenciaService'
import { ModalContext } from '../context/ModalContext'
import DetalleEvento from './DetalleEvento'

const evento = (extra = {}) => ({
  id: 'abc', lugarId: 'l1', genero: 'techno', tipoLugar: 'BOLICHE', imagenPortada: '/img/Generos/TECHNO.jpg',
  titulo: 'Techno Underground', contenido: 'Una noche inolvidable', fechaEvento: '2026-11-28T23:59:00', horaEvento: '23:59',
  likes: 5, cobraEntrada: true, tiposEntrada: [{ nombre: 'General', precio: 6000, cupo: 50 }, { nombre: 'VIP', precio: 9000, cupo: 10 }],
  verificacionEdad: true, edadMinima: 18, linkUbicacion: '', lugarNombre: 'Nikki Club', localidad: 'CAPITAL', ...extra,
})
const lugar = (extra = {}) => ({ id: 'l1', nombre: 'Nikki Club', direccion: 'Av. San Martín 1200', latitud: -32.89, longitud: -68.84, verificado: true, ...extra })
const pagina = (items) => ({ contenido: items, pagina: 0, tamanio: 8, totalElementos: items.length, totalPaginas: 1 })
const VACIA = pagina([])

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

const showModal = vi.fn()
function montar() {
  return render(
    <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
      <MemoryRouter initialEntries={['/evento/abc']}>
        <Routes>
          <Route path="/evento/:id" element={<DetalleEvento />} />
          <Route path="*" element={<p>otra ruta</p>} />
        </Routes>
        <Ubicacion />
      </MemoryRouter>
    </ModalContext.Provider>
  )
}

const anchoOriginal = window.innerWidth
const fijarAncho = (px) => Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: px })

beforeEach(() => {
  autenticado = true
  localStorage.clear()
  showModal.mockClear()
  fijarAncho(1280)
  obtenerEvento.mockReset().mockResolvedValue(evento())
  obtenerLugar.mockReset().mockResolvedValue(lugar())
  buscarEventos.mockReset().mockResolvedValue(VACIA)
  proximosEventosDeLugar.mockReset().mockResolvedValue(VACIA)
  Object.values(AsistenciaService).forEach((fn) => fn.mockReset())
  AsistenciaService.mia.mockResolvedValue({ voy: false, oculta: false })
  AsistenciaService.meGusta.mockResolvedValue({ meGusta: false, likes: 5 })
  AsistenciaService.amigosVan.mockResolvedValue(VACIA)
})

afterEach(() => fijarAncho(anchoOriginal))

describe('DetalleEvento: arquitectura de información', () => {
  it('hero: pila de fotos, chips de tipo, género y edad, y me gusta y compartir fuera de la pila', async () => {
    const { container } = montar()
    await screen.findByRole('heading', { level: 1, name: 'Techno Underground' })
    const pila = container.querySelector('.ui-pila')
    expect(pila).not.toBeNull()
    const chips = container.querySelector('.ui-evento-hero__chips')
    expect(within(chips).getByText('Boliches')).toBeInTheDocument()
    expect(within(chips).getByText('Techno')).toBeInTheDocument()
    expect(within(chips).getByText('+18')).toBeInTheDocument()
    expect(container.querySelector('.ui-chip-fecha')).toBeNull()
    const par = container.querySelector('.ui-acciones-par')
    expect(within(par).getByRole('button', { name: /Me gusta/ })).toBeInTheDocument()
    expect(within(par).getByRole('button', { name: 'Compartir' })).toBeInTheDocument()
    // ningún control encima de las fotos
    expect(pila.contains(par)).toBe(false)
    expect(container.querySelector('.ui-evento-portada')).toBeNull()
  })

  it('lugar con enlace y tick de verificado solo si el lugar es verificado', async () => {
    const { unmount } = montar()
    await screen.findByRole('link', { name: 'Nikki Club' })
    await waitFor(() => expect(screen.getByRole('img', { name: 'Cuenta verificada' })).toBeInTheDocument())
    unmount()
    obtenerLugar.mockResolvedValue(lugar({ verificado: false }))
    montar()
    await screen.findByRole('link', { name: 'Nikki Club' })
    await waitFor(() => expect(obtenerLugar).toHaveBeenCalledTimes(2))
    expect(screen.queryByRole('img', { name: 'Cuenta verificada' })).not.toBeInTheDocument()
  })

  it('datos clave: cuándo con hora, "desde $6.000" y edad', async () => {
    const { container } = montar()
    await screen.findByRole('heading', { level: 1 })
    const fila = container.querySelector('.ui-datos-clave')
    expect(within(fila).getByText('23:59 h')).toBeInTheDocument()
    expect(within(fila).getByText('desde $6.000')).toBeInTheDocument()
    expect(within(fila).getByText('+18')).toBeInTheDocument()
  })

  it('evento gratis y sin restricción de edad: "Gratis" y "Todo público"', async () => {
    obtenerEvento.mockResolvedValue(evento({ cobraEntrada: false, tiposEntrada: [], verificacionEdad: false }))
    const { container } = montar()
    await screen.findByRole('heading', { level: 1 })
    const fila = container.querySelector('.ui-datos-clave')
    expect(within(fila).getByText('Gratis')).toBeInTheDocument()
    expect(within(fila).getByText('Todo público')).toBeInTheDocument()
  })

  it('la celda de entrada no se dibuja si un evento pago no tiene tipos', async () => {
    obtenerEvento.mockResolvedValue(evento({ tiposEntrada: [] }))
    const { container } = montar()
    await screen.findByRole('heading', { level: 1 })
    expect(container.querySelectorAll('.ui-datos-clave__celda')).toHaveLength(2)
  })

  it('ubicación con dirección del lugar y "Cómo llegar"', async () => {
    montar()
    const enlace = await screen.findByRole('link', { name: /ver ubicación/i })
    expect(enlace).toHaveTextContent('Cómo llegar')
    expect(screen.getByText('Av. San Martín 1200')).toBeInTheDocument()
  })

  it('el orden del contenido es título, datos clave, descripción, ubicación, más en el lugar y parecidos', async () => {
    proximosEventosDeLugar.mockResolvedValue(pagina([evento({ id: 'm1', titulo: 'Otro en el lugar' })]))
    buscarEventos.mockResolvedValue(pagina([evento({ id: 'p1', titulo: 'Parecido uno' })]))
    const { container } = montar()
    await screen.findByRole('heading', { level: 2, name: 'Parecidos' })
    const orden = [...container.querySelectorAll('h1, h2')].map((h) => h.textContent)
    // la tarjeta lateral (Entradas) viene después de la columna principal
    expect(orden).toEqual(['Techno Underground', 'Descripción', 'Ubicación', 'Más en Nikki Club', 'Parecidos', 'Entradas'])
  })
})

describe('DetalleEvento: más en el lugar y parecidos', () => {
  it('"Más en {lugar}" pide los próximos del lugar y excluye el evento actual', async () => {
    proximosEventosDeLugar.mockResolvedValue(pagina([evento(), evento({ id: 'm1', titulo: 'Otro en el lugar' })]))
    montar()
    expect(await screen.findByRole('link', { name: /Otro en el lugar/ })).toHaveAttribute('href', '/evento/m1')
    expect(proximosEventosDeLugar).toHaveBeenCalledWith('l1', 0, expect.anything())
    const carrusel = screen.getByRole('heading', { name: 'Más en Nikki Club' }).closest('section')
    expect(within(carrusel).queryByRole('link', { name: /Techno Underground/ })).toBeNull()
  })

  it('si el lugar solo tiene el evento actual no se muestra "Más en"', async () => {
    proximosEventosDeLugar.mockResolvedValue(pagina([evento()]))
    montar()
    await waitFor(() => expect(proximosEventosDeLugar).toHaveBeenCalled())
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('heading', { name: /Más en/ })).not.toBeInTheDocument()
  })

  it('"Parecidos" pide mismo tipo y género, sin el actual y sin repetir los de "Más en"', async () => {
    proximosEventosDeLugar.mockResolvedValue(pagina([evento({ id: 'm1', titulo: 'Del mismo lugar' })]))
    buscarEventos.mockResolvedValue(pagina([evento(), evento({ id: 'm1', titulo: 'Del mismo lugar' }), evento({ id: 'p1', titulo: 'Solo parecido' })]))
    montar()
    await screen.findByRole('heading', { level: 2, name: 'Parecidos' })
    expect(buscarEventos).toHaveBeenCalledWith(expect.objectContaining({ tipoLugar: 'BOLICHE', genero: 'techno' }), expect.anything())
    const parecidos = screen.getByRole('heading', { name: 'Parecidos' }).closest('section')
    expect(within(parecidos).getByRole('link', { name: /Solo parecido/ })).toBeInTheDocument()
    expect(within(parecidos).queryByRole('link', { name: /Del mismo lugar/ })).toBeNull()
    expect(within(parecidos).queryByRole('link', { name: /Techno Underground/ })).toBeNull()
  })

  it('sin género pide solo el tipo de lugar y si todo queda vacío no muestra "Parecidos"', async () => {
    obtenerEvento.mockResolvedValue(evento({ genero: null }))
    buscarEventos.mockResolvedValue(pagina([evento()]))
    montar()
    await waitFor(() => expect(buscarEventos).toHaveBeenCalled())
    const filtros = buscarEventos.mock.calls[0][0]
    expect(filtros.tipoLugar).toBe('BOLICHE')
    expect(filtros.genero).toBeUndefined()
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('heading', { name: 'Parecidos' })).not.toBeInTheDocument()
  })

  it('ya no hay "Más eventos" por localidad', async () => {
    montar()
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('heading', { name: 'Más eventos' })).not.toBeInTheDocument()
  })
})

describe('DetalleEvento: escritorio (>= 1024 px)', () => {
  it('tarjeta lateral con talones y CTA talón, sin barra fija ni sección de entradas repetida', async () => {
    const { container } = montar()
    await screen.findByRole('heading', { level: 1 })
    const lateral = screen.getByRole('complementary', { name: 'Comprar entradas' })
    expect(within(lateral).getByRole('group', { name: 'VIP' })).toBeInTheDocument()
    expect(within(lateral).getByRole('button', { name: 'Elegí tus entradas' })).toBeDisabled()
    expect(within(lateral).getByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Acciones del evento' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('group', { name: 'VIP' })).toHaveLength(1)
    expect(container.querySelectorAll('.ui-entradas')).toHaveLength(1)
  })
})

describe('DetalleEvento: celular (< 1024 px)', () => {
  beforeEach(() => fijarAncho(390))

  it('barra de acción con Asistiré y el CTA talón, y la sección de talones sin botón propio', async () => {
    montar()
    await screen.findByRole('heading', { level: 1 })
    const barra = screen.getByRole('region', { name: 'Acciones del evento' })
    expect(within(barra).getByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
    expect(within(barra).getByRole('button', { name: 'Elegí tus entradas' })).toBeDisabled()
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    const entradas = screen.getByRole('region', { name: 'Elegí tus entradas' })
    expect(within(entradas).getByRole('group', { name: 'VIP' })).toBeInTheDocument()
    expect(within(entradas).queryByRole('button', { name: /Agregar/ })).toBeNull()
  })

  it('el total sigue la selección: VIP x 2 = $18.000 y agrega al carrito local', async () => {
    montar()
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una VIP' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una VIP' }))
    const cta = screen.getByRole('button', { name: 'Agregar 2 entradas al carrito por $18.000' })
    expect(within(cta).getByText('2 entradas')).toBeInTheDocument()
    await userEvent.click(cta)
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 }])
  })

  it('evento gratis: el CTA muestra "Gratis" al elegir', async () => {
    obtenerEvento.mockResolvedValue(evento({ cobraEntrada: false, tiposEntrada: [] }))
    montar()
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una General' }))
    expect(screen.getByRole('button', { name: 'Agregar 1 entrada al carrito, gratis' })).toBeEnabled()
  })

  it('evento pago sin tipos: botón "Sin entradas" deshabilitado', async () => {
    obtenerEvento.mockResolvedValue(evento({ tiposEntrada: [] }))
    montar()
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByRole('button', { name: 'Sin entradas' })).toBeDisabled()
  })

  it('anónimo: el CTA de la barra lleva a /login?redirect=/evento/abc', async () => {
    autenticado = false
    montar()
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una General' }))
    await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=/evento/abc')
    expect(leer()).toEqual([])
  })

  it('el hero está centrado: el contenedor es la misma estructura que en escritorio (la alineación es CSS)', async () => {
    const { container } = montar()
    await screen.findByRole('heading', { level: 1 })
    expect(container.querySelector('.ui-evento-hero')).not.toBeNull()
    expect(container.querySelector('.ui-evento-hero__info h1')).not.toBeNull()
  })
})
