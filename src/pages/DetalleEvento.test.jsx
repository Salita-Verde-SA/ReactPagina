import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

vi.mock('../services/api', () => ({
  construirUrl: (ruta) => `/api${ruta}`,
  ApiError: class ApiError extends Error {
    constructor(status, datos, mensaje) { super(mensaje); this.status = status }
  },
}))
vi.mock('../services/eventosService', () => ({ obtenerEvento: vi.fn(), buscarEventos: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ obtenerLugar: vi.fn() }))
vi.mock('../services/asistenciaService', () => ({
  AsistenciaService: {
    mia: vi.fn(), marcar: vi.fn(), quitar: vi.fn(), ocultar: vi.fn(), amigosVan: vi.fn(),
    meGusta: vi.fn(), darMeGusta: vi.fn(), quitarMeGusta: vi.fn(),
  },
}))
vi.mock('border-beam', () => ({
  BorderBeam: ({ children, active, size, colorVariant, theme }) => (
    <div data-testid="haz-cta" data-active={String(active)} data-size={size} data-color={colorVariant} data-theme={theme}>{children}</div>
  ),
}))

let autenticado = true
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1' } : null }),
}))

import { ApiError } from '../services/api'
import { obtenerEvento, buscarEventos } from '../services/eventosService'
import { obtenerLugar } from '../services/lugaresService'
import { leer } from '../services/carritoLocal'
import { AsistenciaService } from '../services/asistenciaService'
import { ModalContext } from '../context/ModalContext'
import DetalleEvento from './DetalleEvento'

const evento = (extra = {}) => ({
  id: 'abc', publicadorId: 'p1', lugarId: 'l1', genero: 'techno', imagenPortada: '/img/Generos/TECHNO.jpg',
  titulo: 'Noche Techno', contenido: 'Una noche inolvidable', fechaEvento: '2026-12-05T22:00:00', horaEvento: '22:00',
  likes: 5, cobraEntrada: true, tiposEntrada: [{ nombre: 'General', precio: 20000, cupo: 50 }, { nombre: 'VIP', precio: 32000, cupo: 10 }],
  verificacionEdad: true, edadMinima: 18, linkUbicacion: '', lugarNombre: 'Club Uno', localidad: 'CAPITAL', ...extra,
})
const lugar = (extra = {}) => ({ id: 'l1', nombre: 'Club Uno', latitud: -32.89, longitud: -68.84, ...extra })
const PAGINA_VACIA = { contenido: [], pagina: 0, tamanio: 5, totalElementos: 0, totalPaginas: 0 }

const showModal = vi.fn()

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

function renderDetalle(id = 'abc') {
  return render(
    <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
      <MemoryRouter initialEntries={[`/evento/${id}`]}>
        <Routes>
          <Route path="/evento/:id" element={<DetalleEvento />} />
          <Route path="*" element={<p>otra ruta</p>} />
        </Routes>
        <Ubicacion />
      </MemoryRouter>
    </ModalContext.Provider>
  )
}

beforeEach(() => {
  autenticado = true
  localStorage.clear()
  showModal.mockClear()
  obtenerEvento.mockReset().mockResolvedValue(evento())
  obtenerLugar.mockReset().mockResolvedValue(lugar())
  buscarEventos.mockReset().mockResolvedValue(PAGINA_VACIA)
  Object.values(AsistenciaService).forEach((fn) => fn.mockReset())
  AsistenciaService.mia.mockResolvedValue({ voy: false, oculta: false })
  AsistenciaService.meGusta.mockResolvedValue({ meGusta: false, likes: 5 })
  AsistenciaService.amigosVan.mockResolvedValue({ contenido: [], pagina: 0, tamanio: 20, totalElementos: 0, totalPaginas: 0 })
})

describe('DetalleEvento: datos de la API', () => {
  it('carga el evento por :id y muestra título, fecha, hora, descripción y edad mínima', async () => {
    renderDetalle()
    expect(await screen.findByRole('heading', { name: 'Noche Techno' })).toBeInTheDocument()
    expect(obtenerEvento).toHaveBeenCalledWith('abc', expect.anything())
    expect(screen.getByText(/5 de diciembre/)).toBeInTheDocument()
    expect(screen.getByText(/22:00/)).toBeInTheDocument()
    expect(screen.getByText('Una noche inolvidable')).toBeInTheDocument()
    expect(screen.getByText(/\+18/)).toBeInTheDocument()
  })

  it('enlaza al lugar en /lugar/:lugarId', async () => {
    renderDetalle()
    const enlace = await screen.findByRole('link', { name: /Club Uno/ })
    expect(enlace).toHaveAttribute('href', '/lugar/l1')
  })

  it('muestra los tipos de entrada reales con su precio', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const general = screen.getByRole('button', { name: /General/ })
    const vip = screen.getByRole('button', { name: /VIP/ })
    expect(general.textContent).toMatch(/20\.000/)
    expect(vip.textContent).toMatch(/32\.000/)
    expect(screen.queryByText(/WABI/i)).toBeNull()
  })

  it('evento gratuito: muestra "Gratis" en lugar de precios', async () => {
    obtenerEvento.mockResolvedValue(evento({ cobraEntrada: false, tiposEntrada: [] }))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.getAllByText('Gratis').length).toBeGreaterThan(0)
    expect(screen.queryByText(/\$/)).toBeNull()
  })

  it('evento inexistente (404): "Evento no encontrado" con enlace al inicio', async () => {
    obtenerEvento.mockRejectedValue(new ApiError(404, { mensaje: 'Evento no encontrado' }, 'Evento no encontrado'))
    renderDetalle('nope')
    expect(await screen.findByText('Evento no encontrado')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /inicio/i })).toHaveAttribute('href', '/')
  })

  it('otro error: muestra el mensaje y permite reintentar', async () => {
    obtenerEvento.mockRejectedValueOnce(new ApiError(500, null, 'Error 500 en la petición'))
    renderDetalle()
    expect(await screen.findByText('Error 500 en la petición')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: 'Noche Techno' })).toBeInTheDocument()
  })

  it('"Más eventos" lista eventos reales de la API sin el actual', async () => {
    buscarEventos.mockResolvedValue({
      contenido: [evento(), evento({ id: 'otro', titulo: 'Otro show' })], pagina: 0, tamanio: 5, totalElementos: 2, totalPaginas: 1,
    })
    renderDetalle()
    const enlace = await screen.findByRole('link', { name: /Otro show/ })
    expect(enlace).toHaveAttribute('href', '/evento/otro')
    expect(screen.queryByRole('link', { name: /otro-id/ })).toBeNull()
    expect(buscarEventos).toHaveBeenCalledWith(expect.objectContaining({ localidad: 'CAPITAL' }), expect.anything())
  })
})

describe('DetalleEvento: mapa', () => {
  const botonMapa = () => screen.queryByRole('link', { name: /ver ubicación/i })

  it('con linkUbicacion abre esa URL en una pestaña nueva con noopener', async () => {
    obtenerEvento.mockResolvedValue(evento({ linkUbicacion: 'https://maps.app.goo.gl/xyz' }))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await waitFor(() => expect(botonMapa()).toHaveAttribute('href', 'https://maps.app.goo.gl/xyz'))
    expect(botonMapa()).toHaveAttribute('target', '_blank')
    expect(botonMapa().getAttribute('rel')).toMatch(/noopener/)
  })

  it('sin link usa las coordenadas del lugar', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await waitFor(() => expect(botonMapa()).not.toBeNull())
    expect(botonMapa()).toHaveAttribute('href', 'https://www.google.com/maps?q=-32.89,-68.84')
  })

  it('sin link ni coordenadas no muestra el botón', async () => {
    obtenerLugar.mockResolvedValue(lugar({ latitud: null, longitud: null }))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await waitFor(() => expect(obtenerLugar).toHaveBeenCalled())
    expect(botonMapa()).toBeNull()
  })

  it('si el lugar no carga y no hay link, no muestra el botón', async () => {
    obtenerLugar.mockRejectedValue(new Error('x'))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await waitFor(() => expect(obtenerLugar).toHaveBeenCalled())
    expect(botonMapa()).toBeNull()
  })
})

describe('DetalleEvento: sin interacciones simuladas', () => {
  it('no hay contador de asistentes totales ni textos de favorito simulados', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.queryByText(/Asistentes/i)).toBeNull()
    expect(screen.queryByText(/Favorito/i)).toBeNull()
  })
})

describe('DetalleEvento: agregar al carrito', () => {
  it('guarda id real, tipo elegido y cantidad, y avisa con el modal', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: /VIP/ }))
    await userEvent.click(screen.getByRole('button', { name: /aumentar/i }))
    await userEvent.click(screen.getByRole('button', { name: /Agregar al carrito/ }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 }])
    expect(showModal).toHaveBeenCalledWith(expect.stringMatching(/Agregado/), expect.stringContaining('Noche Techno'), 'success')
  })

  it('agregar dos veces el mismo tipo suma las cantidades', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: /Agregar al carrito/ }))
    await userEvent.click(screen.getByRole('button', { name: /Agregar al carrito/ }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 2 }])
  })

  it('anónimo: lleva a /login?redirect=/evento/abc y no escribe el carrito', async () => {
    autenticado = false
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: /Agregar al carrito/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=/evento/abc')
    expect(leer()).toEqual([])
  })
})

describe('DetalleEvento: presentación', () => {
  it('muestra la fecha corta sobre la foto y los tipos de entrada como opciones con aria-pressed', async () => {
    const { container } = renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(container.querySelector('.ui-chip-fecha')).not.toBeNull()
    expect(screen.getByRole('button', { name: /General/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /VIP/ })).toHaveAttribute('aria-pressed', 'false')
  })

  it('la cantidad se limita al mínimo 1 y no baja de ahí', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.getByRole('button', { name: /disminuir/i })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /aumentar/i }))
    expect(screen.getByRole('button', { name: /disminuir/i })).toBeEnabled()
  })
})

describe('DetalleEvento: efecto del CTA', () => {
  it('el CTA está dentro de un beam pulse-inner mono, activo cuando está habilitado', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const haz = screen.getByTestId('haz-cta')
    expect(haz).toHaveAttribute('data-size', 'pulse-inner')
    expect(haz).toHaveAttribute('data-color', 'mono')
    expect(haz).toHaveAttribute('data-active', 'true')
    expect(haz).toContainElement(screen.getByRole('button', { name: /Agregar al carrito/ }))
  })

  it('sin entradas elegibles el CTA está deshabilitado y el beam inactivo', async () => {
    obtenerEvento.mockResolvedValue(evento({ cobraEntrada: true, tiposEntrada: [] }))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.getByRole('button', { name: /Agregar al carrito/ })).toBeDisabled()
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })

  it('el clic dentro del beam sigue ejecutando la acción existente', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: /Agregar al carrito/ }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 }])
  })
})

describe('DetalleEvento: controles sociales', () => {
  it('con sesión muestra Asistiré y el corazón con el conteo, y consulta amigos que van', async () => {
    renderDetalle()
    expect(await screen.findByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Me gusta/ })).toHaveTextContent('5')
    await waitFor(() => expect(AsistenciaService.amigosVan).toHaveBeenCalledWith('abc', expect.anything(), expect.anything()))
  })

  it('anónimo: los botones están pero no se consulta la API social', async () => {
    autenticado = false
    renderDetalle()
    expect(await screen.findByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
    expect(AsistenciaService.mia).not.toHaveBeenCalled()
    expect(AsistenciaService.amigosVan).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Asistiré' }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=/evento/abc')
  })

  it('muestra "N amigos van" cuando la API devuelve amigos visibles', async () => {
    AsistenciaService.amigosVan.mockResolvedValue({
      contenido: [{ id: 'u2', username: 'ana', nombre: 'Ana', apellido: 'P', fotoPerfil: '', privada: false }],
      pagina: 0, tamanio: 20, totalElementos: 1, totalPaginas: 1,
    })
    renderDetalle()
    expect(await screen.findByRole('button', { name: /1 amigo va/ })).toBeInTheDocument()
  })
})

