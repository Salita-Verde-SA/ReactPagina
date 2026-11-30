import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

vi.mock('../services/eventosService', () => ({
  obtenerEvento: vi.fn(),
  crearEvento: vi.fn(),
  actualizarEvento: vi.fn(),
  subirPortada: vi.fn(),
}))
vi.mock('../services/lugaresService', () => ({ misLugares: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { obtenerEvento, crearEvento, actualizarEvento, subirPortada } from '../services/eventosService'
import { misLugares } from '../services/lugaresService'
import { ModalContext } from '../context/ModalContext'
import CrearEventoBoliche from './CrearEventoBoliche'

const showModal = vi.fn()

const lugarVerificado = { id: 'l1', nombre: 'Club Uno', direccion: 'Av. 123', tipo: 'BOLICHE', verificado: true }
const lugarPendiente = { id: 'l2', nombre: 'Bar Pendiente', direccion: 'Calle 9', tipo: 'BAR', verificado: false }

const evento = {
  id: 'abc', lugarId: 'l1', genero: 'techno', titulo: 'Noche Techno', contenido: 'Una gran noche',
  fechaEvento: '2026-12-05T22:00:00', horaEvento: '22:00', entradasTotales: 300, cobraEntrada: true,
  tiposEntrada: [{ nombre: 'General', precio: 1500, cupo: 200 }, { nombre: 'VIP', precio: 4000, cupo: 100 }],
  verificacionEdad: true, edadMinima: 18, capacidadMaximaHabilitada: 800, linkUbicacion: '',
  contactoPublico: 'hola@club.com', esAccesible: false, aceptaMercadoPago: false, generaQrUnico: false,
  tieneColaboradores: false, colaboradoresTexto: '', imagenPortada: '', tipoLugar: 'BOLICHE',
}

function renderPagina(ruta = '/crear-evento-boliche') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
        <Routes>
          <Route path="/crear-evento-boliche" element={<CrearEventoBoliche />} />
          <Route path="/editar-evento/:eventoId" element={<CrearEventoBoliche />} />
          <Route path="/vista-admin-boliche" element={<p>Panel del boliche</p>} />
        </Routes>
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  showModal.mockReset()
  obtenerEvento.mockReset().mockResolvedValue(evento)
  crearEvento.mockReset().mockResolvedValue({ id: 'nuevo' })
  actualizarEvento.mockReset().mockResolvedValue({ id: 'abc' })
  subirPortada.mockReset().mockResolvedValue({})
  misLugares.mockReset().mockResolvedValue([lugarVerificado, lugarPendiente])
})

describe('CrearEventoBoliche: lugares', () => {
  it('ofrece solo los lugares verificados de /lugares/mios', async () => {
    renderPagina()
    expect(await screen.findByRole('option', { name: /Club Uno/ })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Bar Pendiente/ })).not.toBeInTheDocument()
    expect(misLugares).toHaveBeenCalled()
  })

  it('avisa si no hay ningún lugar verificado', async () => {
    misLugares.mockResolvedValue([lugarPendiente])
    renderPagina()
    expect(await screen.findByText(/no tenés ningún lugar verificado/i)).toBeInTheDocument()
  })
})

describe('CrearEventoBoliche: modo creación', () => {
  async function completarFormulario(user, { conPortada = true } = {}) {
    await screen.findByRole('option', { name: /Club Uno/ })
    await user.type(screen.getByLabelText(/Título del evento/), 'Fiesta Nueva')
    await user.type(screen.getByLabelText(/Descripción/), 'Descripción del evento')
    await user.selectOptions(screen.getByLabelText(/Lugar del evento/), 'l1')
    fireEvent.change(screen.getByLabelText(/Fecha y hora/), { target: { value: '2026-12-10T23:30' } })
    await user.selectOptions(screen.getByLabelText(/Género del evento/), 'techno')
    await user.type(screen.getByLabelText(/Contacto público/), 'info@club.com')
    await user.type(screen.getByLabelText(/Capacidad máxima/), '500')
    if (conPortada) {
      const archivo = new File(['x'], 'poster.png', { type: 'image/png' })
      await user.upload(document.getElementById('fotoEventoInput'), archivo)
    }
  }

  it('muestra el título de creación y el botón Crear Evento', async () => {
    renderPagina()
    expect(await screen.findByRole('heading', { name: /Crear evento/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Crear evento/ })).toBeInTheDocument()
    expect(obtenerEvento).not.toHaveBeenCalled()
  })

  it('crea el evento sin publicadorId y sube la portada', async () => {
    const user = userEvent.setup()
    renderPagina()
    await completarFormulario(user)
    // jsdom no ve el archivo subido por user.upload al validar `required`: se envía el formulario directamente
    fireEvent.submit(document.querySelector('form'))

    await waitFor(() => expect(crearEvento).toHaveBeenCalledTimes(1))
    const body = crearEvento.mock.calls[0][0]
    expect(body).toMatchObject({
      titulo: 'Fiesta Nueva', lugarId: 'l1', genero: 'techno', fechaEvento: '2026-12-10T23:30:00', horaEvento: '23:30',
      capacidadMaximaHabilitada: 500, contactoPublico: 'info@club.com',
    })
    expect(body).not.toHaveProperty('publicadorId')
    await waitFor(() => expect(subirPortada).toHaveBeenCalledWith('nuevo', expect.any(File)))
    expect(actualizarEvento).not.toHaveBeenCalled()
    expect(showModal).toHaveBeenCalledWith('Evento creado', expect.any(String), 'success', expect.any(Function))
  })

  it('sin foto no crea el evento y avisa por modal', async () => {
    const user = userEvent.setup()
    renderPagina()
    await completarFormulario(user, { conPortada: false })
    fireEvent.submit(document.querySelector('form'))
    expect(crearEvento).not.toHaveBeenCalled()
    expect(showModal).toHaveBeenCalledWith('Algo salió mal', expect.stringMatching(/foto/i), 'warning')
  })

  it('si el backend rechaza muestra su mensaje en un modal', async () => {
    crearEvento.mockRejectedValue(Object.assign(new Error('La fecha del evento no puede ser pasada'), { status: 400 }))
    const user = userEvent.setup()
    renderPagina()
    await completarFormulario(user)
    // jsdom no ve el archivo subido por user.upload al validar `required`: se envía el formulario directamente
    fireEvent.submit(document.querySelector('form'))
    await waitFor(() => expect(showModal).toHaveBeenCalledWith('Algo salió mal', 'La fecha del evento no puede ser pasada', 'error'))
    expect(subirPortada).not.toHaveBeenCalled()
  })
})

describe('CrearEventoBoliche: modo edición', () => {
  it('carga la publicación y precarga título, lugar y tipos de entrada', async () => {
    renderPagina('/editar-evento/abc')
    expect(await screen.findByRole('heading', { name: 'Editar evento' })).toBeInTheDocument()
    expect(obtenerEvento).toHaveBeenCalledWith('abc')
    expect(await screen.findByDisplayValue('Noche Techno')).toBeInTheDocument()
    expect(screen.getByDisplayValue('General')).toBeInTheDocument()
    expect(screen.getByDisplayValue('VIP')).toBeInTheDocument()
    expect(screen.getByDisplayValue('4000')).toBeInTheDocument()
    expect(screen.getByLabelText(/Lugar del evento/)).toHaveValue('l1')
    expect(screen.getByLabelText(/Género del evento/)).toHaveValue('techno')
    expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeInTheDocument()
  })

  it('guardar sin portada nueva hace PUT y no sube portada', async () => {
    const user = userEvent.setup()
    renderPagina('/editar-evento/abc')
    const titulo = await screen.findByDisplayValue('Noche Techno')
    await user.clear(titulo)
    await user.type(titulo, 'Noche Techno 2')
    await user.click(screen.getByRole('button', { name: /Guardar cambios/ }))

    await waitFor(() => expect(actualizarEvento).toHaveBeenCalledTimes(1))
    const [id, body] = actualizarEvento.mock.calls[0]
    expect(id).toBe('abc')
    expect(body).toMatchObject({ titulo: 'Noche Techno 2', lugarId: 'l1', edadMinima: 18 })
    expect(body.tiposEntrada).toEqual([
      { nombre: 'General', precio: 1500, cupo: 200 },
      { nombre: 'VIP', precio: 4000, cupo: 100 },
    ])
    expect(body).not.toHaveProperty('publicadorId')
    expect(crearEvento).not.toHaveBeenCalled()
    expect(subirPortada).not.toHaveBeenCalled()
    expect(showModal).toHaveBeenCalledWith('Evento actualizado', expect.any(String), 'success', expect.any(Function))
  })

  it('con portada nueva hace PUT y sube la portada', async () => {
    const user = userEvent.setup()
    renderPagina('/editar-evento/abc')
    await screen.findByDisplayValue('Noche Techno')
    const archivo = new File(['y'], 'nueva.png', { type: 'image/png' })
    await user.upload(document.getElementById('fotoEventoInput'), archivo)
    await user.click(screen.getByRole('button', { name: /Guardar cambios/ }))

    await waitFor(() => expect(actualizarEvento).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(subirPortada).toHaveBeenCalledWith('abc', archivo))
  })

  it('404: muestra el mensaje y un enlace al panel, sin formulario', async () => {
    obtenerEvento.mockRejectedValue(Object.assign(new Error('Evento no encontrado'), { status: 404 }))
    renderPagina('/editar-evento/zzz')
    expect(await screen.findByText(/Evento no encontrado/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /panel/i })).toHaveAttribute('href', '/vista-admin-boliche')
    expect(screen.queryByLabelText(/Título del evento/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Guardar cambios/ })).not.toBeInTheDocument()
  })
})

describe('CrearEventoBoliche: sistema de diseño', () => {
  it('tiene un único h1, secciones h2 y un único botón primario', async () => {
    renderPagina()
    await screen.findByRole('option', { name: /Club Uno/ })
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    for (const nombre of ['Información básica', 'Género', 'Entradas y acceso', 'Imagen y contacto', 'Datos del lugar']) {
      expect(screen.getByRole('heading', { level: 2, name: nombre })).toBeInTheDocument()
    }
    expect(document.querySelectorAll('form .ui-boton--primario')).toHaveLength(1)
  })

  it('los valores booleanos usan interruptores con nombre accesible', async () => {
    renderPagina()
    await screen.findByRole('option', { name: /Club Uno/ })
    const cobrar = screen.getByRole('switch', { name: '¿Cobrar entrada?' })
    expect(cobrar).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(cobrar)
    expect(screen.getByRole('switch', { name: '¿Cobrar entrada?' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('switch', { name: 'Aceptar Mercado Pago' })).toBeInTheDocument()
  })

  it('al cobrar entrada se pueden añadir y quitar categorías con botones nombrados', async () => {
    renderPagina()
    await screen.findByRole('option', { name: /Club Uno/ })
    await userEvent.click(screen.getByRole('switch', { name: '¿Cobrar entrada?' }))
    expect(screen.getByRole('button', { name: 'Eliminar categoría 1' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /Añadir categoría/ }))
    expect(screen.getAllByRole('button', { name: /Eliminar categoría/ })).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar categoría 2' }))
    expect(screen.getAllByRole('button', { name: /Eliminar categoría/ })).toHaveLength(1)
  })

  it('en edición muestra la portada actual con texto alternativo', async () => {
    obtenerEvento.mockResolvedValue({ ...evento, imagenPortada: '/img/Generos/TECHNO.jpg' })
    renderPagina('/editar-evento/abc')
    expect(await screen.findByRole('img', { name: /Vista previa de la portada/ })).toBeInTheDocument()
  })
})
