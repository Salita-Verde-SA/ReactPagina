import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

vi.mock('../services/api', () => ({
  apiFetch: vi.fn(),
  construirUrl: (ruta) => `/api${ruta}`,
}))
vi.mock('../services/lugaresService', () => ({
  obtenerLugar: vi.fn(),
  proximosEventosDeLugar: vi.fn(),
  amigosEnLugar: vi.fn(),
  relacionLugar: vi.fn(),
  seguirLugar: vi.fn(),
  dejarDeSeguirLugar: vi.fn(),
}))
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ autenticado: false, usuario: null }) }))

import { obtenerLugar, proximosEventosDeLugar } from '../services/lugaresService'
import PaginaLugar from './PaginaLugar'

const lugar = (extra = {}) => ({
  id: 'l1', nombre: 'Club Uno', direccion: 'Av. San Martín 1234', localidad: 'GODOY_CRUZ', tipo: 'BOLICHE',
  latitud: -32.89, longitud: -68.84, capacidad: 800, logo: '/img/Lugares/Queen.jpg', fotos: ['/img/Lugares/Wabi.jpg'],
  horarios: [{ dia: 'Viernes', apertura: '23:00', cierre: '06:00' }, { dia: 'Sábado', apertura: '23:30', cierre: '06:30' }],
  descripcion: 'Bailá toda la noche', telefono: '+54 261 555 5555', email: 'hola@clubuno.com', sitioWeb: 'https://clubuno.example.com',
  ...extra,
})
const evento = (id) => ({ id, titulo: `Evento ${id}`, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', likes: 1 })
const pagina = (items, pag, totalPaginas) => ({ contenido: items, pagina: pag, tamanio: 12, totalElementos: items.length, totalPaginas })

function renderLugar(id = 'l1') {
  return render(
    <MemoryRouter initialEntries={[`/lugar/${id}`]}>
      <Routes>
        <Route path="/lugar/:id" element={<PaginaLugar />} />
      </Routes>
    </MemoryRouter>
  )
}

const error404 = () => Object.assign(new Error('Lugar no encontrado'), { status: 404 })

beforeEach(() => {
  obtenerLugar.mockReset().mockResolvedValue(lugar())
  proximosEventosDeLugar.mockReset().mockResolvedValue(pagina([evento('a')], 0, 1))
})

describe('PaginaLugar: seguir el lugar como un perfil', () => {
  it('muestra el contador público de seguidores y, sin sesión, "Seguir" lleva al login de vuelta al lugar', async () => {
    obtenerLugar.mockResolvedValue(lugar({ estadisticas: { totalSeguidores: 1200 } }))
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    expect(screen.getByText(/1200 seguidores|1\.200 seguidores/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Seguir' })).toHaveAttribute('href', '/login?redirect=%2Flugar%2Fl1')
  })

  it('el botón de seguir comparte fila y forma con "Cómo llegar" y el de compartir', async () => {
    renderLugar()
    const seguir = await screen.findByRole('link', { name: 'Seguir' })
    const acciones = seguir.closest('.ui-lugar-detalle__acciones')
    expect(acciones).not.toBeNull()
    expect(within(acciones).getByRole('link', { name: /Cómo llegar/ })).toBeInTheDocument()
    expect(within(acciones).getByRole('button', { name: 'Compartir lugar' })).toBeInTheDocument()
  })

  it('un lugar sin estadísticas muestra 0 seguidores sin romper', async () => {
    renderLugar()
    expect(await screen.findByText('0 seguidores')).toBeInTheDocument()
  })
})

describe('PaginaLugar: datos del lugar', () => {
  it('muestra nombre, tipo, localidad, dirección, capacidad y descripción', async () => {
    renderLugar()
    expect(await screen.findByRole('heading', { name: 'Club Uno', level: 1 })).toBeInTheDocument()
    expect(obtenerLugar).toHaveBeenCalledWith('l1', expect.anything())
    expect(screen.getByText(/Boliches/)).toBeInTheDocument()
    expect(screen.getByText(/Godoy Cruz/)).toBeInTheDocument()
    expect(screen.getByText(/Av\. San Martín 1234/)).toBeInTheDocument()
    expect(screen.getByText(/800/)).toBeInTheDocument()
    expect(screen.getByText('Bailá toda la noche')).toBeInTheDocument()
  })

  it('muestra los horarios', async () => {
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    const horarios = screen.getByRole('list', { name: /horarios/i })
    expect(within(horarios).getByText(/Viernes/)).toBeInTheDocument()
    expect(within(horarios).getByText(/23:00/)).toBeInTheDocument()
    expect(within(horarios).getByText(/06:30/)).toBeInTheDocument()
  })

  it('muestra logo y fotos', async () => {
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    expect(screen.getByAltText('Logo de Club Uno')).toHaveAttribute('src', '/img/Lugares/Queen.jpg')
    expect(screen.getByAltText(/Foto 1 de Club Uno/)).toHaveAttribute('src', '/img/Lugares/Wabi.jpg')
  })

  it('muestra los datos de contacto disponibles y omite los que faltan', async () => {
    obtenerLugar.mockResolvedValue(lugar({ email: null, sitioWeb: '' }))
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    expect(screen.getByRole('link', { name: /\+54 261 555 5555/ })).toHaveAttribute('href', 'tel:+542615555555')
    expect(screen.queryByRole('link', { name: /hola@clubuno/ })).toBeNull()
    expect(screen.queryByRole('link', { name: /clubuno\.example/ })).toBeNull()
  })

  it('con email y sitio web enlaza a ambos', async () => {
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    expect(screen.getByRole('link', { name: /hola@clubuno\.com/ })).toHaveAttribute('href', 'mailto:hola@clubuno.com')
    const web = screen.getByRole('link', { name: /clubuno\.example\.com/ })
    expect(web).toHaveAttribute('href', 'https://clubuno.example.com')
    expect(web.getAttribute('rel')).toMatch(/noopener/)
  })
})

describe('PaginaLugar: mapa', () => {
  it('con coordenadas enlaza a Google Maps por lat,lng', async () => {
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    const mapa = screen.getByRole('link', { name: /ver en el mapa/i })
    expect(mapa).toHaveAttribute('href', 'https://www.google.com/maps?q=-32.89,-68.84')
    expect(mapa).toHaveAttribute('target', '_blank')
  })

  it('sin coordenadas usa la dirección', async () => {
    obtenerLugar.mockResolvedValue(lugar({ latitud: null, longitud: null }))
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    expect(screen.getByRole('link', { name: /ver en el mapa/i })).toHaveAttribute(
      'href',
      `https://www.google.com/maps?q=${encodeURIComponent('Av. San Martín 1234')}`
    )
  })

  it('sin coordenadas ni dirección no muestra el enlace', async () => {
    obtenerLugar.mockResolvedValue(lugar({ latitud: null, longitud: null, direccion: '' }))
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    expect(screen.queryByRole('link', { name: /ver en el mapa/i })).toBeNull()
  })
})

describe('PaginaLugar: estados del lugar', () => {
  it('404: "Lugar no encontrado"', async () => {
    obtenerLugar.mockRejectedValue(error404())
    renderLugar('nope')
    expect(await screen.findByText('Lugar no encontrado')).toBeInTheDocument()
    expect(proximosEventosDeLugar).not.toHaveBeenCalled()
  })

  it('otro error: muestra el mensaje y reintenta', async () => {
    obtenerLugar.mockRejectedValueOnce(new Error('Error 500 en la petición'))
    renderLugar()
    expect(await screen.findByText('Error 500 en la petición')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: 'Club Uno', level: 1 })).toBeInTheDocument()
  })

  it('no hay botón de seguir', async () => {
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    expect(screen.queryByRole('button', { name: /seguir/i })).toBeNull()
  })
})

describe('PaginaLugar: próximos eventos', () => {
  it('lista los eventos del lugar con enlace al detalle', async () => {
    renderLugar()
    const enlace = await screen.findByRole('link', { name: /Evento a/ })
    expect(enlace).toHaveAttribute('href', '/evento/a')
    expect(proximosEventosDeLugar).toHaveBeenCalledWith('l1', 0, expect.anything())
    expect(screen.queryByRole('button', { name: 'Ver más' })).toBeNull()
  })

  it('"Ver más" agrega la página siguiente y desaparece al llegar al final', async () => {
    proximosEventosDeLugar
      .mockResolvedValueOnce(pagina([evento('a'), evento('b')], 0, 2))
      .mockResolvedValueOnce(pagina([evento('c')], 1, 2))
    renderLugar()
    await screen.findByRole('link', { name: /Evento a/ })
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }))
    expect(await screen.findByRole('link', { name: /Evento c/ })).toBeInTheDocument()
    expect(proximosEventosDeLugar).toHaveBeenLastCalledWith('l1', 1, expect.anything())
    expect(screen.getByRole('link', { name: /Evento a/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Evento b/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver más' })).toBeNull()
  })

  it('sin eventos muestra el estado vacío', async () => {
    proximosEventosDeLugar.mockResolvedValue(pagina([], 0, 0))
    renderLugar()
    expect(await screen.findByText(/no tiene eventos programados/i)).toBeInTheDocument()
  })

  it('si falla la carga de eventos muestra error con Reintentar', async () => {
    proximosEventosDeLugar.mockRejectedValueOnce(new Error('Error 500 en la petición'))
    renderLugar()
    expect(await screen.findByText('Error 500 en la petición')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('link', { name: /Evento a/ })).toBeInTheDocument()
  })
})

describe('PaginaLugar: tick de verificado', () => {
  it('un lugar verificado muestra el mismo tick verde de las cuentas verificadas junto al nombre', async () => {
    obtenerLugar.mockResolvedValue(lugar({ verificado: true }))
    renderLugar()
    const titulo = await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    const tick = screen.getByRole('img', { name: 'Cuenta verificada' })
    expect(tick).toHaveClass('ui-tick')
    expect(titulo.parentElement).toContainElement(tick)
    expect(screen.queryByText('Lugar verificado')).not.toBeInTheDocument()
  })

  it('un lugar no verificado no muestra tick', async () => {
    obtenerLugar.mockResolvedValue(lugar({ verificado: false }))
    renderLugar()
    await screen.findByRole('heading', { name: 'Club Uno', level: 1 })
    expect(screen.queryByRole('img', { name: 'Cuenta verificada' })).not.toBeInTheDocument()
  })
})
