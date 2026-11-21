import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/lugaresService', () => ({ lugaresPendientes: vi.fn(), verificarLugar: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { lugaresPendientes, verificarLugar } from '../services/lugaresService'
import { ModalContext } from '../context/ModalContext'
import VistaAdministrador from './VistaAdministrador'

const showModal = vi.fn()

const pendiente = (id, nombre) => ({
  id, nombre, direccion: `Calle ${id}`, localidad: 'MAIPU', tipo: 'BAR', telefono: '261 555 0000', email: `${id}@mail.com`, verificado: false,
})
const pagina = (items, pag = 0, totalPaginas = 1) => ({ contenido: items, pagina: pag, tamanio: 20, totalElementos: items.length, totalPaginas })

function renderPanel() {
  return render(
    <MemoryRouter>
      <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
        <VistaAdministrador />
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  showModal.mockReset()
  lugaresPendientes.mockReset().mockResolvedValue(pagina([pendiente('p1', 'Bar Uno'), pendiente('p2', 'Bar Dos')]))
  verificarLugar.mockReset().mockResolvedValue({ id: 'p1', verificado: true })
})

describe('VistaAdministrador', () => {
  it('lista los lugares pendientes de /lugares/pendientes, sin datos mock', async () => {
    renderPanel()
    expect(await screen.findByRole('heading', { name: 'Bar Uno', level: 3 })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bar Dos', level: 3 })).toBeInTheDocument()
    expect(lugaresPendientes).toHaveBeenCalledWith(0)
    expect(screen.queryByText(/Eduardo Perez|Nikki Club|Fiestas del Sol/)).not.toBeInTheDocument()
  })

  it('Verificar llama al endpoint y el lugar desaparece de la lista', async () => {
    const user = userEvent.setup()
    renderPanel()
    await screen.findByRole('heading', { name: 'Bar Uno', level: 3 })
    const tarjeta = screen.getByRole('heading', { name: 'Bar Uno', level: 3 }).closest('article')
    await user.click(within(tarjeta).getByRole('button', { name: /Verificar/ }))

    await waitFor(() => expect(verificarLugar).toHaveBeenCalledWith('p1'))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Bar Uno', level: 3 })).not.toBeInTheDocument())
    expect(screen.getByRole('heading', { name: 'Bar Dos', level: 3 })).toBeInTheDocument()
    expect(showModal).toHaveBeenCalledWith('Lugar verificado', expect.stringContaining('Bar Uno'), 'success')
  })

  it('si verificar falla conserva el lugar y muestra el error', async () => {
    verificarLugar.mockRejectedValue(new Error('Lugar no encontrado'))
    const user = userEvent.setup()
    renderPanel()
    const tarjeta = (await screen.findByRole('heading', { name: 'Bar Uno', level: 3 })).closest('article')
    await user.click(within(tarjeta).getByRole('button', { name: /Verificar/ }))
    await waitFor(() => expect(showModal).toHaveBeenCalledWith('Error', 'Lugar no encontrado', 'error'))
    expect(screen.getByRole('heading', { name: 'Bar Uno', level: 3 })).toBeInTheDocument()
  })

  it('sin pendientes muestra el mensaje vacío', async () => {
    lugaresPendientes.mockResolvedValue(pagina([]))
    renderPanel()
    expect(await screen.findByText(/No hay lugares pendientes/)).toBeInTheDocument()
  })

  it('el resto de las secciones muestran Próximamente, sin datos de ejemplo', async () => {
    const user = userEvent.setup()
    renderPanel()
    await screen.findByRole('heading', { name: 'Bar Uno', level: 3 })
    for (const nombre of [/Gestionar Usuarios/, /Estadísticas/, /Configuración/]) {
      await user.click(screen.getByRole('link', { name: nombre }))
    }
    expect(screen.getAllByText(/Próximamente/).length).toBeGreaterThanOrEqual(3)
    expect(screen.queryByText(/Juan Pérez|María González|Carlos Boliche/)).not.toBeInTheDocument()
  })

  it('no manipula el DOM directamente: la sección activa se refleja con clases de React', async () => {
    const user = userEvent.setup()
    renderPanel()
    await screen.findByRole('heading', { name: 'Bar Uno', level: 3 })
    expect(document.getElementById('section-pendientes')).toHaveClass('general-admin__section--active')
    await user.click(screen.getByRole('link', { name: /Estadísticas/ }))
    expect(document.getElementById('section-stats')).toHaveClass('general-admin__section--active')
    expect(document.getElementById('section-pendientes')).not.toHaveClass('general-admin__section--active')
  })
})
