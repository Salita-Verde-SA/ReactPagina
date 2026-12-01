import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/eventosService', () => ({ misEventos: vi.fn(), eliminarEvento: vi.fn() }))
vi.mock('../services/lugaresService', () => ({
  misLugares: vi.fn(),
  crearLugar: vi.fn(),
  subirComprobanteLugar: vi.fn(),
}))
vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { misEventos, eliminarEvento } from '../services/eventosService'
import { misLugares, crearLugar, subirComprobanteLugar } from '../services/lugaresService'
import { useAuth } from '../hooks/useAuth'
import { ModalContext } from '../context/ModalContext'
import VistaAdminBoliche from './VistaAdminBoliche'

const showModal = vi.fn()

const futuro = '2099-12-05T22:00:00'
const eventoA = { id: 'e1', titulo: 'Noche Techno', lugarId: 'l1', lugarNombre: 'Club Uno', fechaEvento: futuro, entradasTotales: 400, entradasDisponibles: 150 }
const eventoB = { id: 'e2', titulo: 'Fiesta Cachengue', lugarId: 'l1', lugarNombre: 'Club Uno', fechaEvento: futuro, entradasTotales: 0, entradasDisponibles: 0 }
const lugares = [
  { id: 'l1', nombre: 'Club Uno', direccion: 'Av. San Martín 1234', localidad: 'GODOY_CRUZ', tipo: 'BOLICHE', verificado: true },
  { id: 'l2', nombre: 'Salón Pendiente', direccion: 'Calle 9', localidad: 'CAPITAL', tipo: 'BAR', verificado: false },
]
const pagina = (items) => ({ contenido: items, pagina: 0, tamanio: 50, totalElementos: items.length, totalPaginas: 1 })

function renderPanel() {
  return render(
    <MemoryRouter>
      <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
        <VistaAdminBoliche />
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

const lugaresSeccion = () => within(document.getElementById('section-places'))

async function irA(user, nombre) {
  await user.click(screen.getByRole('tab', { name: nombre }))
}

let promptSpy
beforeEach(() => {
  showModal.mockReset()
  useAuth.mockReturnValue({ usuario: { id: 'u1', localidad: 'LUJAN_DE_CUYO', roles: ['USER', 'GERENTE'] } })
  misEventos.mockReset().mockResolvedValue(pagina([eventoA, eventoB]))
  eliminarEvento.mockReset().mockResolvedValue(null)
  misLugares.mockReset().mockResolvedValue(lugares)
  crearLugar.mockReset().mockResolvedValue({ id: 'l3' })
  subirComprobanteLugar.mockReset().mockResolvedValue({})
  promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => 'x')
})
afterEach(() => promptSpy.mockRestore())

describe('VistaAdminBoliche: eventos', () => {
  it('lista los eventos de /publicaciones/mias, sin datos fijos', async () => {
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Eventos')
    expect(await screen.findByText('Noche Techno')).toBeInTheDocument()
    expect(screen.getByText('Fiesta Cachengue')).toBeInTheDocument()
    expect(screen.queryByText('Fiesta Electrónica')).not.toBeInTheDocument()
    expect(screen.queryByText(/Nikki Club/)).not.toBeInTheDocument()
    expect(misEventos).toHaveBeenCalledWith(expect.objectContaining({ page: 0 }))
  })

  it('cada evento tiene un enlace Editar hacia /editar-evento/:id', async () => {
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Eventos')
    await screen.findByText('Noche Techno')
    const editar = screen.getAllByRole('link', { name: /Editar/ })
    expect(editar.map((a) => a.getAttribute('href'))).toEqual(['/editar-evento/e1', '/editar-evento/e2'])
  })

  it('borrar pide confirmación por modal y al confirmar llama DELETE y quita el evento', async () => {
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Eventos')
    await screen.findByText('Noche Techno')
    await user.click(screen.getAllByRole('button', { name: /Eliminar/ })[0])

    expect(eliminarEvento).not.toHaveBeenCalled()
    const [titulo, mensaje, tipo, onConfirm] = showModal.mock.calls.at(-1)
    expect(titulo).toMatch(/eliminaci/i)
    expect(mensaje).toMatch(/Noche Techno/)
    expect(tipo).toBe('danger')

    await onConfirm()
    expect(eliminarEvento).toHaveBeenCalledWith('e1')
    await waitFor(() => expect(screen.queryByText('Noche Techno')).not.toBeInTheDocument())
    expect(screen.getByText('Fiesta Cachengue')).toBeInTheDocument()
  })

  it('si el DELETE falla conserva el evento y muestra el error', async () => {
    eliminarEvento.mockRejectedValue(new Error('No sos el dueño'))
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Eventos')
    await screen.findByText('Noche Techno')
    await user.click(screen.getAllByRole('button', { name: /Eliminar/ })[0])
    await showModal.mock.calls.at(-1)[3]()
    expect(showModal).toHaveBeenLastCalledWith('Algo salió mal', 'No sos el dueño', 'error')
    expect(screen.getByText('Noche Techno')).toBeInTheDocument()
  })

  it('sin eventos muestra el mensaje vacío', async () => {
    misEventos.mockResolvedValue(pagina([]))
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Eventos')
    expect(await screen.findByText(/No tenés eventos/)).toBeInTheDocument()
  })
})

describe('VistaAdminBoliche: lugares', () => {
  it('lista los lugares de /lugares/mios con su estado', async () => {
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Lugares')
    expect(await lugaresSeccion().findByRole('heading', { name: 'Club Uno', level: 3 })).toBeInTheDocument()
    expect(lugaresSeccion().getByRole('heading', { name: 'Salón Pendiente', level: 3 })).toBeInTheDocument()
    expect(lugaresSeccion().getByText('Verificado')).toBeInTheDocument()
    expect(lugaresSeccion().getByText('Pendiente')).toBeInTheDocument()
  })

  async function completarAltaLugar(user, { localidad } = {}) {
    await irA(user, 'Lugares')
    await lugaresSeccion().findByRole('heading', { name: 'Club Uno', level: 3 })
    await user.type(screen.getByLabelText(/Nombre del lugar/), 'Bar Nuevo')
    await user.type(screen.getByLabelText(/Dirección completa/), 'Calle Falsa 123')
    await user.selectOptions(screen.getByLabelText(/Tipo de lugar/), 'BAR')
    if (localidad) await user.selectOptions(screen.getByLabelText(/Localidad/), localidad)
    const archivo = new File(['x'], 'boleta.pdf', { type: 'application/pdf' })
    await user.upload(document.getElementById('lugar-comprobante-input'), archivo)
    return archivo
  }

  it('el selector de localidad arranca en la del usuario', async () => {
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Lugares')
    expect(screen.getByLabelText(/Localidad/)).toHaveValue('LUJAN_DE_CUYO')
  })

  it('crea el lugar sin administradorId y con la localidad elegida', async () => {
    const user = userEvent.setup()
    renderPanel()
    const archivo = await completarAltaLugar(user, { localidad: 'MAIPU' })
    fireEvent.submit(document.querySelector('#section-places form'))

    await waitFor(() => expect(crearLugar).toHaveBeenCalledTimes(1))
    const body = crearLugar.mock.calls[0][0]
    expect(body).toEqual({ nombre: 'Bar Nuevo', direccion: 'Calle Falsa 123', localidad: 'MAIPU', tipo: 'BAR' })
    expect(body).not.toHaveProperty('administradorId')
    await waitFor(() => expect(subirComprobanteLugar).toHaveBeenCalledWith('l3', archivo))
    expect(await lugaresSeccion().findByRole('heading', { name: 'Bar Nuevo', level: 3 })).toBeInTheDocument()
    expect(showModal).toHaveBeenCalledWith('Solicitud Enviada', expect.any(String), 'success', expect.any(Function))
  })

  it('con la localidad por defecto envía la del usuario', async () => {
    const user = userEvent.setup()
    renderPanel()
    await completarAltaLugar(user)
    fireEvent.submit(document.querySelector('#section-places form'))
    await waitFor(() => expect(crearLugar).toHaveBeenCalled())
    expect(crearLugar.mock.calls[0][0].localidad).toBe('LUJAN_DE_CUYO')
  })

  it('si el backend rechaza el alta muestra su mensaje', async () => {
    crearLugar.mockRejectedValue(new Error('La localidad es obligatoria'))
    const user = userEvent.setup()
    renderPanel()
    await completarAltaLugar(user)
    fireEvent.submit(document.querySelector('#section-places form'))
    await waitFor(() => expect(showModal).toHaveBeenCalledWith('Algo salió mal', 'La localidad es obligatoria', 'error'))
    expect(subirComprobanteLugar).not.toHaveBeenCalled()
  })
})

describe('VistaAdminBoliche: escaneo QR', () => {
  it('muestra Próximamente con el botón deshabilitado y nunca llama prompt()', async () => {
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Escanear entradas')
    expect(screen.getByText('Próximamente: validación de entradas con QR')).toBeInTheDocument()
    const seccion = document.getElementById('section-scan')
    const boton = within(seccion).getByRole('button')
    expect(boton).toBeDisabled()
    await user.click(boton)
    expect(promptSpy).not.toHaveBeenCalled()
  })
})

describe('VistaAdminBoliche: sistema de diseño', () => {
  it('tiene un único h1, la acción "Crear evento" y las secciones como pestañas', async () => {
    renderPanel()
    expect(await screen.findByRole('heading', { level: 1, name: 'Club Uno' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('link', { name: /Crear evento/ })).toHaveAttribute('href', '/crear-evento')
    expect(screen.getByRole('tab', { name: 'Estadísticas' })).toHaveAttribute('aria-selected', 'true')
  })

  it('las estadísticas se eligen con un Segmentado General | lugares verificados', async () => {
    const user = userEvent.setup()
    renderPanel()
    const tabs = await screen.findByRole('tablist', { name: 'Estadísticas por lugar' })
    expect(within(tabs).getAllByRole('tab').map((t) => t.textContent)).toEqual(['General', 'Club Uno'])
    await user.click(within(tabs).getByRole('tab', { name: 'Club Uno' }))
    expect(within(tabs).getByRole('tab', { name: 'Club Uno' })).toHaveAttribute('aria-selected', 'true')
  })

  it('cada métrica es una tarjeta con su etiqueta y valor', async () => {
    renderPanel()
    await screen.findByRole('tablist', { name: 'Estadísticas por lugar' })
    const tarjetas = [...document.querySelectorAll('.gerente-metrica')]
    expect(tarjetas.map((t) => t.querySelector('.gerente-metrica__etiqueta').textContent)).toEqual([
      'Eventos', 'Entradas ofrecidas', 'Lugares verificados',
    ])
    expect(document.querySelector('i[class*="fa"]')).toBeNull()
  })

  it('los eventos son filas con editar y eliminar con nombre accesible y foto con alt', async () => {
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Eventos')
    await screen.findByText('Noche Techno')
    expect(screen.getByRole('link', { name: 'Editar Noche Techno' })).toHaveAttribute('href', '/editar-evento/e1')
    expect(screen.getByRole('button', { name: 'Eliminar Noche Techno' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Noche Techno' })).toBeInTheDocument()
  })

  it('con 3 o más lugares verificados el Segmentado se desplaza horizontalmente', async () => {
    misLugares.mockResolvedValue([
      ...lugares,
      { id: 'l3', nombre: 'Bar Tres', direccion: 'x', tipo: 'BAR', verificado: true },
      { id: 'l4', nombre: 'Bar Cuatro', direccion: 'y', tipo: 'BAR', verificado: true },
    ])
    renderPanel()
    const tabs = await screen.findByRole('tablist', { name: 'Estadísticas por lugar' })
    await waitFor(() => expect(within(tabs).getAllByRole('tab')).toHaveLength(4))
    expect(tabs).toHaveClass('ui-segmentado')
  })
})

describe('VistaAdminBoliche: borradores y lugares', () => {
  const borrador = { id: 'b1', titulo: 'Mi borrador', lugarId: 'l1', lugarNombre: 'Club Uno', estado: 'BORRADOR', entradasTotales: 0, entradasDisponibles: 0 }

  it('un borrador lleva la insignia, "Continuar" hacia el asistente y "Descartar" con confirmación', async () => {
    misEventos.mockResolvedValue(pagina([borrador, eventoA]))
    eliminarEvento.mockResolvedValue(null)
    const user = userEvent.setup()
    renderPanel()
    await user.click(screen.getByRole('tab', { name: 'Eventos' }))
    const fila = (await screen.findByRole('heading', { name: 'Mi borrador', level: 3 })).closest('li')
    expect(within(fila).getByText('Borrador')).toBeInTheDocument()
    expect(within(fila).getByRole('link', { name: /Continuar/ })).toHaveAttribute('href', '/editar-evento/b1')
    await user.click(within(fila).getByRole('button', { name: /Descartar/ }))
    expect(showModal).toHaveBeenCalledWith('Descartar borrador', expect.stringContaining('Mi borrador'), 'danger', expect.any(Function))
    await showModal.mock.calls.at(-1)[3]()
    expect(eliminarEvento).toHaveBeenCalledWith('b1')
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Mi borrador', level: 3 })).not.toBeInTheDocument())
  })

  it('cada lugar enlaza a su página de edición', async () => {
    const user = userEvent.setup()
    renderPanel()
    await irA(user, 'Lugares')
    const fila = (await lugaresSeccion().findByRole('heading', { name: 'Club Uno', level: 3 })).closest('li')
    expect(within(fila).getByRole('link', { name: /Editar Club Uno/ })).toHaveAttribute('href', '/gerente/lugares/l1')
  })
})

