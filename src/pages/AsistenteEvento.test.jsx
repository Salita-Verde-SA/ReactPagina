import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

vi.mock('../services/eventosService', () => ({
  obtenerEvento: vi.fn(),
  crearBorrador: vi.fn(),
  guardarBorrador: vi.fn(),
  publicarBorrador: vi.fn(),
  actualizarEvento: vi.fn(),
  subirFotoEvento: vi.fn(),
  ordenarFotosEvento: vi.fn(),
  eliminarFotoEvento: vi.fn(),
}))
vi.mock('../services/lugaresService', () => ({ misLugares: vi.fn() }))

import {
  actualizarEvento,
  crearBorrador,
  eliminarFotoEvento,
  guardarBorrador,
  obtenerEvento,
  ordenarFotosEvento,
  publicarBorrador,
} from '../services/eventosService'
import { misLugares } from '../services/lugaresService'
import AsistenteEvento from './AsistenteEvento'

const lugar = { id: 'l1', nombre: 'Brader', tipo: 'BAR', verificado: true, generos: ['cocteleria'], direccion: 'Calle 123', ubicacionVerificada: true, localidad: 'CAPITAL' }
const publicado = {
  id: 'abc', estado: 'PUBLICADA', titulo: 'Techno Fest', lugarId: 'l1', generos: ['techno'], fechaEvento: '2099-12-05T22:00:00', horaEvento: '22:00',
  imagenes: ['a.webp', 'b.webp', 'c.webp'], imagenPortada: 'a.webp', cobraEntrada: true, tiposEntrada: [{ nombre: 'General', precio: 3000 }, { nombre: 'VIP', precio: 6000 }],
}
const borradorVacio = { id: 'b1', estado: 'BORRADOR', titulo: '', lugarId: 'l1', generos: ['cocteleria'], imagenes: ['a.webp'], imagenPortada: 'a.webp' }

function Ubicacion() {
  const l = useLocation()
  return <p data-testid="ruta">{l.pathname}</p>
}

function dibujar(ruta = '/crear-evento') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/crear-evento" element={<AsistenteEvento />} />
        <Route path="/editar-evento/:eventoId" element={<AsistenteEvento />} />
        <Route path="/evento/:id" element={<Ubicacion />} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  misLugares.mockResolvedValue([lugar])
  crearBorrador.mockResolvedValue({ id: 'b1' })
  guardarBorrador.mockResolvedValue({})
})

describe('AsistenteEvento', () => {
  it('abre en "Fotos" con los cuatro pasos en orden y sin fotos pide al menos una', async () => {
    const user = userEvent.setup()
    dibujar()
    expect(await screen.findByRole('heading', { name: 'Fotos del evento' })).toBeInTheDocument()
    const pasos = within(screen.getByRole('list', { name: '' })).getAllByRole('listitem')
    expect(pasos.map((p) => p.textContent.replace(/\d|\(completado\)/g, '').trim())).toEqual(['Fotos', 'Datos', 'Entradas y precios', 'Revisión'])
    expect(pasos[0]).toHaveAttribute('aria-current', 'step')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByText('Agregá al menos una foto para la portada')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Fotos del evento' })).toBeInTheDocument()
  })

  it('un lugar sin verificar no deja crear: explica qué falta', async () => {
    misLugares.mockResolvedValue([{ ...lugar, verificado: false }])
    dibujar()
    expect(await screen.findByText('Primero necesitás un lugar verificado')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir al panel' })).toHaveAttribute('href', '/vista-admin-boliche')
  })

  it('un borrador sin título abre en el paso de datos; "Siguiente" muestra el error junto al campo y le da el foco', async () => {
    obtenerEvento.mockResolvedValue(borradorVacio)
    const user = userEvent.setup()
    dibujar('/editar-evento/b1')
    expect(await screen.findByRole('heading', { name: 'Datos del evento' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByText('Poné un título')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Datos del evento' })).toBeInTheDocument()
    expect(screen.getByLabelText('Título')).toHaveFocus()
  })

  it('los géneros arrancan con los del lugar y no son obligatorios', async () => {
    obtenerEvento.mockResolvedValue({ ...borradorVacio, generos: ['cocteleria'] })
    const user = userEvent.setup()
    dibujar('/editar-evento/b1')
    await screen.findByRole('heading', { name: 'Datos del evento' })
    expect(screen.getByRole('button', { name: 'Coctelería' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('1 de 5')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Coctelería' }))
    expect(screen.getByText('0 de 5')).toBeInTheDocument()
  })

  it('al editar un evento publicado los pasos se pueden recorrer en cualquier orden y "Guardar cambios" envía el PUT', async () => {
    obtenerEvento.mockResolvedValue(publicado)
    actualizarEvento.mockResolvedValue({ id: 'abc' })
    const user = userEvent.setup()
    dibujar('/editar-evento/abc')
    expect(await screen.findByRole('heading', { name: 'Editar evento' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Entradas y precios' }))
    expect(await screen.findByRole('heading', { name: 'Entradas y precios', level: 2 })).toBeInTheDocument()
    expect(screen.getByDisplayValue('General')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Guardar cambios' })[0])
    await waitFor(() => expect(actualizarEvento).toHaveBeenCalledTimes(1))
    const [id, cuerpo] = actualizarEvento.mock.calls[0]
    expect(id).toBe('abc')
    expect(cuerpo).toMatchObject({ titulo: 'Techno Fest', generos: ['techno'], fechaEvento: '2099-12-05T22:00:00', cobraEntrada: true })
    expect(cuerpo).not.toHaveProperty('imagenes')
    expect(guardarBorrador).not.toHaveBeenCalled()
    expect(await screen.findByTestId('ruta')).toHaveTextContent('/evento/abc')
  })

  it('un borrador completo se publica desde la revisión y lleva al detalle', async () => {
    obtenerEvento.mockResolvedValue({ ...publicado, estado: 'BORRADOR' })
    publicarBorrador.mockResolvedValue({ id: 'abc' })
    const user = userEvent.setup()
    dibujar('/editar-evento/abc')
    expect(await screen.findByRole('heading', { name: 'Revisá tu evento' })).toBeInTheDocument()
    expect(screen.getByText('Está todo listo para publicar.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Publicar evento' }))
    await waitFor(() => expect(publicarBorrador).toHaveBeenCalledWith('abc'))
    expect(await screen.findByTestId('ruta')).toHaveTextContent('/evento/abc')
  })

  it('un 400 al publicar con paso lleva a ese paso con los errores del servidor', async () => {
    obtenerEvento.mockResolvedValue({ ...publicado, estado: 'BORRADOR' })
    publicarBorrador.mockRejectedValue(Object.assign(new Error('Faltan datos'), { datos: { campos: { titulo: 'Poné un título' }, paso: 2 } }))
    const user = userEvent.setup()
    dibujar('/editar-evento/abc')
    await screen.findByRole('heading', { name: 'Revisá tu evento' })
    await user.click(screen.getByRole('button', { name: 'Publicar evento' }))
    expect(await screen.findByRole('heading', { name: 'Datos del evento' })).toBeInTheDocument()
    expect(screen.getByText('Poné un título')).toBeInTheDocument()
  })

  it('un evento inexistente muestra el error y el enlace al panel, sin formulario', async () => {
    obtenerEvento.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }))
    dibujar('/editar-evento/nada')
    expect(await screen.findByText('Este evento no existe o ya no está disponible.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al panel' })).toHaveAttribute('href', '/vista-admin-boliche')
    expect(screen.queryByRole('button', { name: 'Siguiente' })).toBeNull()
  })

  it('reordenar fotos con el botón Subir manda el orden completo y la nueva primera pasa a ser la portada', async () => {
    obtenerEvento.mockResolvedValue({ ...publicado })
    ordenarFotosEvento.mockResolvedValue({ imagenes: ['c.webp', 'a.webp', 'b.webp'] })
    const user = userEvent.setup()
    dibujar('/editar-evento/abc')
    await screen.findByRole('heading', { name: 'Fotos del evento' })
    await user.click(screen.getByRole('button', { name: 'Subir la foto 3' }))
    await user.click(screen.getByRole('button', { name: 'Subir la foto 2' }))
    expect(ordenarFotosEvento).toHaveBeenNthCalledWith(1, 'abc', ['a.webp', 'c.webp', 'b.webp'])
    await waitFor(() => expect(ordenarFotosEvento).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('status')).toHaveTextContent(/Foto movida a la posición/)
  })

  it('si el servidor rechaza quitar la última foto la lista vuelve como estaba', async () => {
    obtenerEvento.mockResolvedValue({ ...publicado, imagenes: ['a.webp'], imagenPortada: 'a.webp' })
    eliminarFotoEvento.mockRejectedValue(new Error('Un evento publicado necesita al menos una foto'))
    const user = userEvent.setup()
    dibujar('/editar-evento/abc')
    await screen.findByRole('heading', { name: 'Fotos del evento' })
    await user.click(screen.getByRole('button', { name: 'Quitar la foto 1' }))
    expect(await screen.findByText('Un evento publicado necesita al menos una foto')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar la foto 1' })).toBeInTheDocument()
  })
})

describe('AsistenteEvento: autoguardado', () => {
  it('guarda el borrador una sola vez, 2 s después del último cambio, y muestra "Guardado"', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      obtenerEvento.mockResolvedValue(borradorVacio)
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      dibujar('/editar-evento/b1')
      const campo = await screen.findByLabelText('Título')
      await user.type(campo, 'Noche house')
      expect(guardarBorrador).not.toHaveBeenCalled()
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1900)
      })
      expect(guardarBorrador).not.toHaveBeenCalled()
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300)
      })
      expect(guardarBorrador).toHaveBeenCalledTimes(1)
      expect(guardarBorrador.mock.calls[0][0]).toBe('b1')
      expect(guardarBorrador.mock.calls[0][1]).toMatchObject({ titulo: 'Noche house' })
      expect(await screen.findByText('Guardado')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('al cambiar de paso guarda enseguida lo pendiente', async () => {
    // cobra entrada pero sin tipos: el borrador abre en el paso 3
    obtenerEvento.mockResolvedValue({ ...publicado, estado: 'BORRADOR', tiposEntrada: [] })
    const user = userEvent.setup()
    dibujar('/editar-evento/abc')
    await screen.findByRole('heading', { name: 'Entradas y precios', level: 2 })
    await user.type(screen.getByLabelText('Cupo total (opcional)'), '120')
    await user.click(screen.getByRole('button', { name: 'Atrás' }))
    await waitFor(() => expect(guardarBorrador).toHaveBeenCalledTimes(1))
    expect(guardarBorrador.mock.calls[0][1]).toMatchObject({ entradasTotales: 120 })
  })
})
