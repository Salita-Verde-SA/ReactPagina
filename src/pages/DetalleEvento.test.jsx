import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

vi.mock('../services/api', () => ({
  construirUrl: (ruta) => `/api${ruta}`,
  ApiError: class ApiError extends Error {
    constructor(status, datos, mensaje) { super(mensaje); this.status = status }
  },
}))
vi.mock('../services/eventosService', () => ({ obtenerEvento: vi.fn(), buscarEventos: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ obtenerLugar: vi.fn(), proximosEventosDeLugar: vi.fn() }))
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
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1' } : null }),
}))

vi.mock('../components/evento/HojaCompartir', () => ({
  default: ({ evento, lugarNombre, onCerrar }) => (
    <div role="dialog" aria-label="Compartir este evento">
      <span>{`hoja:${evento.id}:${lugarNombre ?? ''}`}</span>
      <button type="button" onClick={onCerrar}>Cerrar hoja</button>
    </div>
  ),
}))

import { ApiError } from '../services/api'
import { obtenerEvento, buscarEventos } from '../services/eventosService'
import { obtenerLugar, proximosEventosDeLugar } from '../services/lugaresService'
import { leer } from '../services/carritoLocal'
import { AsistenciaService } from '../services/asistenciaService'
import { ModalContext } from '../context/ModalContext'
import DetalleEvento from './DetalleEvento'

const evento = (extra = {}) => ({
  id: 'abc', publicadorId: 'p1', lugarId: 'l1', generos: ['techno'], imagenPortada: '/img/Generos/TECHNO.jpg',
  titulo: 'Noche Techno', contenido: 'Una noche inolvidable', fechaEvento: '2026-12-05T22:00:00', horaEvento: '22:00',
  likes: 5, cobraEntrada: true, tiposEntrada: [{ nombre: 'General', precio: 20000, cupo: 50 }, { nombre: 'VIP', precio: 32000, cupo: 10 }],
  verificacionEdad: true, edadMinima: 18, ubicacion: null, lugarNombre: 'Club Uno', localidad: 'CAPITAL', ...extra,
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
  proximosEventosDeLugar.mockReset().mockResolvedValue(PAGINA_VACIA)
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
    expect(screen.getByText('Sáb 5 dic')).toBeInTheDocument()
    expect(screen.getAllByText(/22:00/).length).toBeGreaterThan(0) // pila y datos clave
    expect(screen.getByText('Una noche inolvidable')).toBeInTheDocument()
    expect(screen.getAllByText(/\+18/).length).toBeGreaterThan(0) // chip sobre la foto y dato clave de edad
  })

  it('enlaza al lugar en /lugar/:lugarId', async () => {
    renderDetalle()
    const enlace = await screen.findByRole('link', { name: /Club Uno/ })
    expect(enlace).toHaveAttribute('href', '/lugar/l1')
  })

  it('muestra los tipos de entrada reales como talones con su precio', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const general = screen.getByRole('group', { name: 'General' })
    const vip = screen.getByRole('group', { name: 'VIP' })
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
})

describe('DetalleEvento: mapa', () => {
  const botonMapa = () => screen.queryByRole('link', { name: /ver ubicación/i })

  it('con ubicacion.enlaceMapa abre esa URL en una pestaña nueva con noopener', async () => {
    obtenerEvento.mockResolvedValue(evento({ ubicacion: { direccion: 'Calle 1', enlaceMapa: 'https://maps.app.goo.gl/xyz', propia: false, verificada: true } }))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await waitFor(() => expect(botonMapa()).toHaveAttribute('href', 'https://maps.app.goo.gl/xyz'))
    expect(botonMapa()).toHaveAttribute('target', '_blank')
    expect(botonMapa().getAttribute('rel')).toMatch(/noopener/)
  })

  it('con cuatro géneros muestra dos y "+2"', async () => {
    obtenerEvento.mockResolvedValue(evento({ generos: ['cocteleria', 'house', 'techno', 'rock'] }))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(await screen.findByText('Coctelería')).toBeInTheDocument()
    expect(screen.getByText('House')).toBeInTheDocument()
    expect(screen.getByText('+2')).toBeInTheDocument()
    expect(screen.queryByText('Rock')).toBeNull()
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
  const sumar = (nombre) => userEvent.click(screen.getByRole('button', { name: `Sumar una ${nombre}` }))

  it('al cargar no hay nada elegido: el CTA invita a elegir con "Elegí tus entradas"', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.getByRole('button', { name: 'Elegí tus entradas' })).toBeEnabled()
  })

  it('tocar el CTA vacío no agrega nada: lleva el foco a los talones', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const cta = screen.getByRole('button', { name: 'Elegí tus entradas' })
    expect(cta.closest('.ui-cta-talon__envoltorio').querySelector('[data-vacio]')).not.toBeNull()
    await userEvent.click(cta)
    expect(leer()).toEqual([])
    expect(screen.getByRole('button', { name: 'Sumar una General' })).toHaveFocus()
  })

  it('guarda id real, tipo y cantidad elegidos y confirma en el CTA (sin modal)', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await sumar('VIP')
    await sumar('VIP')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar 2 entradas al carrito por $64.000' }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 }])
    expect(screen.getByRole('button', { name: 'Listo, están en tu carrito. Ver carrito' })).toBeInTheDocument()
    expect(showModal).not.toHaveBeenCalled()
    // las cantidades vuelven a 0
    expect(screen.queryByRole('button', { name: /Quitar una/ })).toBeNull()
  })

  it('agrega varios tipos a la vez, uno por tipo', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await sumar('General')
    await sumar('General')
    await sumar('VIP')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar 3 entradas al carrito por $72.000' }))
    expect(leer()).toEqual([
      { publicacionId: 'abc', tipoEntrada: 'General', cantidad: 2 },
      { publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 },
    ])
  })

  it('agregar dos veces el mismo tipo suma las cantidades en el carrito', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await sumar('General')
    await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
    await sumar('General')
    await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 2 }])
  })

  it('anónimo con entradas elegidas: lleva a /login?redirect=/evento/abc y no escribe el carrito', async () => {
    autenticado = false
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await sumar('General')
    await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=/evento/abc')
    expect(leer()).toEqual([])
  })

  it('un evento gratis suma entradas y el CTA dice "Gratis"', async () => {
    obtenerEvento.mockResolvedValue(evento({ cobraEntrada: false, tiposEntrada: [] }))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await sumar('General')
    expect(screen.getByRole('button', { name: 'Agregar 1 entrada al carrito, gratis' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 }])
  })

  it('recién agregado dura 3 s y luego el CTA vuelve a "Elegí tus entradas"', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderDetalle()
      await screen.findByRole('heading', { name: 'Noche Techno' })
      await sumar('General')
      await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
      expect(screen.getByRole('button', { name: /Listo, están en tu carrito/ })).toBeInTheDocument()
      await act(async () => { vi.advanceTimersByTime(2900) })
      expect(screen.getByRole('button', { name: /Listo, están en tu carrito/ })).toBeInTheDocument()
      await act(async () => { vi.advanceTimersByTime(200) })
      expect(screen.getByRole('button', { name: 'Elegí tus entradas' })).toBeEnabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('"Ver carrito" lleva a /carrito', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await sumar('General')
    await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Listo, están en tu carrito. Ver carrito' }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/carrito')
  })

  it('elegir otra cantidad mientras está confirmado vuelve a mostrar la selección', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await sumar('General')
    await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
    await sumar('VIP')
    expect(screen.getByRole('button', { name: 'Agregar 1 entrada al carrito por $32.000' })).toBeEnabled()
  })
})

describe('DetalleEvento: presentación', () => {
  it('muestra la pila de fotos con la fecha y los tipos de entrada como talones sin elegir', async () => {
    const { container } = renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(container.querySelector('.ui-pila')).not.toBeNull()
    expect(container.querySelector('.ui-pila__fecha')).toHaveTextContent('5')
    expect(container.querySelector('.ui-chip-fecha')).toBeNull()
    expect(screen.getByRole('group', { name: 'General' })).not.toHaveAttribute('data-elegido')
    expect(screen.getByRole('group', { name: 'VIP' })).not.toHaveAttribute('data-elegido')
  })

  it('las cantidades suben y bajan por tipo y el talón queda elegido; el máximo es 10', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una General' }))
    expect(screen.getByRole('group', { name: 'General' })).toHaveAttribute('data-elegido')
    for (let i = 0; i < 9; i += 1) await userEvent.click(screen.getByRole('button', { name: 'Sumar una General' }))
    expect(screen.getByRole('button', { name: 'Sumar una General' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar una General' }))
    expect(screen.getByRole('button', { name: 'Sumar una General' })).toBeEnabled()
  })
})

describe('DetalleEvento: efecto del CTA', () => {
  it('el CTA está dentro de un beam pulse-inner mono, activo solo cuando está habilitado', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const haz = screen.getByTestId('haz-cta')
    expect(haz).toHaveAttribute('data-size', 'pulse-inner')
    expect(haz).toHaveAttribute('data-color', 'mono')
    expect(haz).toHaveAttribute('data-active', 'false') // todavía sin entradas elegidas
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una General' }))
    expect(haz).toHaveAttribute('data-active', 'true')
    expect(haz).toContainElement(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
  })

  it('sin entradas elegibles el CTA dice "Sin entradas", está deshabilitado y el beam inactivo', async () => {
    obtenerEvento.mockResolvedValue(evento({ cobraEntrada: true, tiposEntrada: [] }))
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.getByRole('button', { name: 'Sin entradas' })).toBeDisabled()
    expect(screen.getByTestId('haz-cta')).toHaveAttribute('data-active', 'false')
  })

  it('el clic dentro del beam ejecuta la acción de agregar', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una General' }))
    await userEvent.click(screen.getByRole('button', { name: /Agregar 1 entrada/ }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 }])
  })
})

describe('DetalleEvento: compartir', () => {
  it('"Compartir" abre la hoja con el evento y el lugar, y se cierra desde la hoja', async () => {
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Compartir' }))
    expect(screen.getByRole('dialog', { name: 'Compartir este evento' })).toBeInTheDocument()
    expect(screen.getByText('hoja:abc:Club Uno')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar hoja' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(showModal).not.toHaveBeenCalled()
  })

  it('anónimo también puede abrir la hoja (para copiar el enlace)', async () => {
    autenticado = false
    renderDetalle()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Compartir' }))
    expect(screen.getByRole('dialog', { name: 'Compartir este evento' })).toBeInTheDocument()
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

