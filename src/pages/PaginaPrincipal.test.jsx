import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))
vi.mock('../hooks/useChatbotScript', () => ({ useChatbotScript: vi.fn() }))

let autenticado = false
let localidadId = 'CAPITAL'
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1' } : null }),
}))
vi.mock('../context/LocalidadContext', () => ({
  useLocalidad: () => ({
    localidadSeleccionada: localidadId,
    localidadActual: { id: localidadId, nombre: localidadId === 'MAIPU' ? 'Maipú' : 'Capital' },
  }),
}))

import { buscarEventos } from '../services/eventosService'
import PaginaPrincipal from './PaginaPrincipal'

const pagina = (items) => ({ contenido: items, pagina: 0, tamanio: 10, totalElementos: items.length, totalPaginas: 1 })
const evento = (id, titulo, extra = {}) => ({ id, titulo, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', likes: 3, ...extra })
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

beforeEach(() => {
  buscarEventos.mockReset()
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

  it('conserva la estructura de carrusel y grillas', async () => {
    respuestaPorOrden()
    const { container } = renderPagina()
    await screen.findByText(/Destacado Uno/)
    await screen.findByText(/Likeado Uno/)
    expect(container.querySelector('.eventos-destacados .tarjeta-recomendado')).not.toBeNull()
    expect(container.querySelector('.eventos-recomendados .tarjeta-recomendado')).not.toBeNull()
    expect(container.querySelector('.eventos-likeados-grid .tarjeta-recomendado')).not.toBeNull()
  })
})

describe('PaginaPrincipal: filtros del servidor', () => {
  it('elegir "Boliches" agrega tipoLugar=BOLICHE y elegir un género agrega genero', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    buscarEventos.mockClear()
    await userEvent.click(screen.getAllByRole('button', { name: /Boliches/ })[0])
    await waitFor(() => expect(ultimasLlamadas().every((f) => f.tipoLugar === 'BOLICHE')).toBe(true))
    expect(ultimasLlamadas()).toHaveLength(3)

    buscarEventos.mockClear()
    await userEvent.click(screen.getAllByRole('button', { name: /Techno/ })[0])
    await waitFor(() => expect(ultimasLlamadas().every((f) => f.tipoLugar === 'BOLICHE' && f.genero === 'techno')).toBe(true))
    expect(ultimasLlamadas()).toHaveLength(3)
  })

  it('"Mostrar todos" quita tipoLugar y genero', async () => {
    respuestaPorOrden()
    renderPagina()
    await screen.findByText(/Destacado Uno/)
    await userEvent.click(screen.getAllByRole('button', { name: /Boliches/ })[0])
    await userEvent.click(screen.getAllByRole('button', { name: /Techno/ })[0])
    buscarEventos.mockClear()
    const derecha = document.querySelector('.barra-lateral-derecha')
    await userEvent.click(within(derecha).getByRole('button', { name: /Mostrar Todos/ }))
    await waitFor(() => expect(ultimasLlamadas()).toHaveLength(3))
    ultimasLlamadas().forEach((f) => {
      expect(f).not.toHaveProperty('tipoLugar')
      expect(f).not.toHaveProperty('genero')
    })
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
    await userEvent.click(screen.getAllByRole('button', { name: /Boliches/ })[0])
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
  const seccionAmigos = () => screen.queryByText(/Algunos de tus amigos/)?.closest('.secciones')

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

describe('PaginaPrincipal: banner', () => {
  it('muestra la localidad y la fecha real de hoy', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 20, 12, 0, 0))
    respuestaPorOrden()
    const { container } = renderPagina()
    const banner = container.querySelector('.banner')
    expect(banner.textContent).toContain('Capital')
    expect(banner.textContent).toMatch(/viernes,? 20 de noviembre/i)
    expect(banner.textContent).not.toMatch(/Agosto/)
    await waitFor(() => expect(buscarEventos).toHaveBeenCalled())
  })

  it('cambia con otra fecha y localidad', async () => {
    localidadId = 'MAIPU'
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 25, 12, 0, 0))
    respuestaPorOrden()
    const { container } = renderPagina()
    const banner = container.querySelector('.banner')
    expect(banner.textContent).toContain('Maipú')
    expect(banner.textContent).toMatch(/25 de diciembre/i)
    await waitFor(() => expect(buscarEventos).toHaveBeenCalled())
  })
})
