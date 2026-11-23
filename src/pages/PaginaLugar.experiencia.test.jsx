import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

vi.mock('../services/api', () => ({ apiFetch: vi.fn(), construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/lugaresService', () => ({
  obtenerLugar: vi.fn(),
  proximosEventosDeLugar: vi.fn(),
  amigosEnLugar: vi.fn(),
  relacionLugar: vi.fn(),
  seguirLugar: vi.fn(),
  dejarDeSeguirLugar: vi.fn(),
}))

let autenticado = true
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ autenticado, usuario: autenticado ? { id: 'u1' } : null }),
}))

import { obtenerLugar, proximosEventosDeLugar, amigosEnLugar } from '../services/lugaresService'
import { textoAmigos } from '../utils/amigosLugar'
import PaginaLugar from './PaginaLugar'

const lugar = (extra = {}) => ({
  id: 'l1', nombre: 'Nikki Club', direccion: 'Av. San Martín 1200', localidad: 'CAPITAL', tipo: 'BOLICHE',
  latitud: -32.89, longitud: -68.84, capacidad: 1200, logo: '/img/logo.jpg', fotos: ['/img/foto.jpg'], verificado: true,
  horarios: [
    { dia: 'Jueves', apertura: '22:00', cierre: '04:00' }, { dia: 'Viernes', apertura: '23:00', cierre: '05:00' },
    { dia: 'Sábado', apertura: '23:30', cierre: '06:30' }, { dia: 'Domingo', apertura: '20:00', cierre: '02:00' },
  ],
  descripcion: 'Bailá toda la noche', ...extra,
})
const evento = (id, extra = {}) => ({ id, titulo: `Evento ${id}`, fechaEvento: '2026-12-05T22:00:00', horaEvento: '22:00', precioMinimo: 6000, ...extra })
const pagina = (items) => ({ contenido: items, pagina: 0, tamanio: 12, totalElementos: items.length, totalPaginas: 1 })

const montar = () =>
  render(
    <MemoryRouter initialEntries={['/lugar/l1']}>
      <Routes><Route path="/lugar/:id" element={<PaginaLugar />} /></Routes>
    </MemoryRouter>
  )

beforeEach(() => {
  autenticado = true
  vi.useRealTimers()
  obtenerLugar.mockReset().mockResolvedValue(lugar())
  proximosEventosDeLugar.mockReset().mockResolvedValue(pagina([evento('a'), evento('b')]))
  amigosEnLugar.mockReset().mockResolvedValue({ van: 1, fueron: 3 })
  window.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve())
  HTMLMediaElement.prototype.pause = vi.fn()
})
afterEach(() => vi.useRealTimers())

describe('textoAmigos', () => {
  it('singular, plural y combinaciones', () => {
    expect(textoAmigos({ van: 1, fueron: 3 })).toBe('1 amigo va a eventos de acá · 3 fueron')
    expect(textoAmigos({ van: 3, fueron: 1 })).toBe('3 amigos van a eventos de acá · 1 fue')
    expect(textoAmigos({ van: 2, fueron: 0 })).toBe('2 amigos van a eventos de acá')
    expect(textoAmigos({ van: 0, fueron: 5 })).toBe('5 amigos fueron a eventos de acá')
    expect(textoAmigos({ van: 0, fueron: 1 })).toBe('1 amigo fue a eventos de acá')
    expect(textoAmigos({ van: 0, fueron: 0 })).toBe('')
    expect(textoAmigos()).toBe('')
  })
})

describe('PaginaLugar: cabecera', () => {
  it('con video usa VideoLugar (sin hover fino: foto y botón "Reproducir video")', async () => {
    obtenerLugar.mockResolvedValue(lugar({ video: { version: 'abc123def456' } }))
    const { container } = montar()
    await screen.findByRole('heading', { level: 1, name: 'Nikki Club' })
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
    expect(container.querySelector('.ui-lugar-video')).not.toBeNull()
    expect(container.querySelector('video')).toBeNull()
  })

  it('sin video usa la primera foto como portada decorativa y el logo en un disco', async () => {
    const { container } = montar()
    await screen.findByRole('heading', { level: 1, name: 'Nikki Club' })
    expect(container.querySelector('.ui-lugar-portada__img')).toHaveAttribute('src', '/img/foto.jpg')
    expect(container.querySelector('.ui-lugar-portada__img')).toHaveAttribute('alt', '')
    expect(screen.getByAltText('Logo de Nikki Club')).toHaveAttribute('src', '/img/logo.jpg')
  })

  it('sin video ni fotos pero con logo, la portada es el logo ampliado', async () => {
    obtenerLugar.mockResolvedValue(lugar({ fotos: [] }))
    const { container } = montar()
    await screen.findByRole('heading', { level: 1 })
    expect(container.querySelector('.ui-lugar-portada__img--logo')).toHaveAttribute('src', '/img/logo.jpg')
  })

  it('sin video, fotos ni logo muestra el ícono del tipo de lugar', async () => {
    obtenerLugar.mockResolvedValue(lugar({ fotos: [], logo: '' }))
    const { container } = montar()
    await screen.findByRole('heading', { level: 1 })
    expect(container.querySelector('.ui-lugar-portada__icono')).not.toBeNull()
    expect(container.querySelector('.ui-lugar-portada__img')).toBeNull()
  })

  it('"Cómo llegar" por coordenadas y botón de compartir', async () => {
    montar()
    const enlace = await screen.findByRole('link', { name: /ver en el mapa/i })
    expect(enlace).toHaveTextContent('Cómo llegar')
    expect(enlace).toHaveAttribute('href', 'https://www.google.com/maps?q=-32.89,-68.84')
    expect(screen.getByRole('button', { name: 'Compartir lugar' })).toBeInTheDocument()
  })
})

describe('PaginaLugar: horarios', () => {
  it('destaca la fila de hoy y deja el resto en un desplegable', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 21, 12, 0)) // sábado
    const { container } = montar()
    await screen.findByRole('heading', { level: 1, name: 'Nikki Club' })
    expect(container.querySelector('.ui-lugar-detalle__hoy')).toHaveTextContent('Hoy 23:30 – 06:30')
    const detalle = container.querySelector('details')
    expect(within(detalle).getByText('Ver todos los horarios')).toBeInTheDocument()
    expect(within(detalle).getAllByRole('listitem')).toHaveLength(4)
  })

  it('si hoy no abre dice "Hoy Cerrado" (la tarjeta nunca queda vacía) y deja el listado', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 18, 12, 0)) // miércoles: no abre
    const { container } = montar()
    await screen.findByRole('heading', { level: 1 })
    expect(container.querySelector('.ui-lugar-detalle__hoy')).toHaveTextContent('Hoy Cerrado')
    expect(screen.getByRole('list', { name: 'Horarios' })).toBeInTheDocument()
  })
})

describe('PaginaLugar: amigos en el lugar', () => {
  it('con sesión muestra la línea con el conteo agregado y sin nombres', async () => {
    montar()
    expect(await screen.findByText('1 amigo va a eventos de acá · 3 fueron')).toBeInTheDocument()
    expect(amigosEnLugar).toHaveBeenCalledWith('l1', expect.anything())
  })

  it('anónimo: no llama al endpoint ni muestra la línea', async () => {
    autenticado = false
    montar()
    await screen.findByRole('heading', { level: 1 })
    expect(amigosEnLugar).not.toHaveBeenCalled()
    expect(screen.queryByText(/amigo/)).not.toBeInTheDocument()
  })

  it('con 0/0 no se muestra', async () => {
    amigosEnLugar.mockResolvedValue({ van: 0, fueron: 0 })
    montar()
    await screen.findByRole('heading', { level: 1 })
    await waitFor(() => expect(amigosEnLugar).toHaveBeenCalled())
    expect(screen.queryByText(/amigo/)).not.toBeInTheDocument()
  })

  it('si el endpoint falla la línea simplemente no aparece', async () => {
    amigosEnLugar.mockRejectedValue(new Error('x'))
    montar()
    await screen.findByRole('heading', { level: 1 })
    await waitFor(() => expect(amigosEnLugar).toHaveBeenCalled())
    expect(screen.queryByText(/amigo/)).not.toBeInTheDocument()
  })
})

describe('PaginaLugar: próximos eventos en agenda', () => {
  it('los lista como filas de agenda con hora y precio', async () => {
    const { container } = montar()
    await screen.findByRole('link', { name: /Evento a/ })
    expect(container.querySelector('ul.ui-agenda')).not.toBeNull()
    expect(screen.getAllByText('22:00 h').length).toBe(2)
    expect(screen.getAllByText(/6\.000/).length).toBe(2)
  })
})
