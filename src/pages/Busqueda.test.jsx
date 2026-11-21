import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))
vi.mock('../context/LocalidadContext', () => ({
  useLocalidad: () => ({
    localidadSeleccionada: 'CAPITAL',
    localidadActual: { id: 'CAPITAL', nombre: 'Capital' },
    localidades: [
      { id: 'CAPITAL', nombre: 'Capital' },
      { id: 'MAIPU', nombre: 'Maipú' },
    ],
  }),
}))

import { buscarEventos } from '../services/eventosService'
import Busqueda from './Busqueda'
import { BusquedaProvider, useBusqueda } from '../context/BusquedaContext'

const evento = (id) => ({ id, titulo: `Evento ${id}`, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', likes: 1 })
const pagina = (pag, totalPaginas = 3, items = [evento('a'), evento('b')]) => ({
  contenido: items, pagina: pag, tamanio: 12, totalElementos: totalPaginas * 12 - 6, totalPaginas,
})

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

function renderBusqueda(url = '/buscar') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Busqueda />
      <Ubicacion />
    </MemoryRouter>
  )
}

const ultimoFiltro = () => buscarEventos.mock.calls.at(-1)[0]
const url = () => screen.getByTestId('ubicacion').textContent

beforeEach(() => {
  buscarEventos.mockReset()
  buscarEventos.mockImplementation(async (filtros) => pagina(filtros.page ?? 0))
})

describe('Busqueda: URL -> consulta', () => {
  it('la petición incluye q, tipoLugar y page de la URL', async () => {
    renderBusqueda('/buscar?q=rock&tipoLugar=BAR&page=2')
    await screen.findByText(/Evento a/)
    expect(ultimoFiltro()).toMatchObject({ q: 'rock', tipoLugar: 'BAR', page: 2 })
  })

  it('la localidad por defecto es la actual del contexto', async () => {
    renderBusqueda('/buscar?q=rock')
    await screen.findByText(/Evento a/)
    expect(ultimoFiltro().localidad).toBe('CAPITAL')
    expect(screen.getByLabelText('Localidad')).toHaveValue('CAPITAL')
  })

  it('una localidad en la URL gana sobre la del contexto', async () => {
    renderBusqueda('/buscar?localidad=MAIPU')
    await screen.findByText(/Evento a/)
    expect(ultimoFiltro().localidad).toBe('MAIPU')
  })

  it('"Todas" las localidades no envía localidad', async () => {
    renderBusqueda('/buscar?localidad=TODAS')
    await screen.findByText(/Evento a/)
    expect(ultimoFiltro()).not.toHaveProperty('localidad')
  })

  it('los controles reflejan la URL', async () => {
    renderBusqueda('/buscar?q=rock&tipoLugar=BOLICHE&genero=techno&orden=likes&precioMax=5000&desde=2026-12-01&hasta=2026-12-31')
    await screen.findByText(/Evento a/)
    expect(screen.getByLabelText('Texto')).toHaveValue('rock')
    expect(screen.getByLabelText('Tipo de lugar')).toHaveValue('BOLICHE')
    expect(screen.getByLabelText('Género')).toHaveValue('techno')
    expect(screen.getByLabelText('Ordenar por')).toHaveValue('likes')
    expect(screen.getByLabelText('Precio máximo')).toHaveValue(5000)
    expect(screen.getByLabelText('Desde')).toHaveValue('2026-12-01')
    expect(screen.getByLabelText('Hasta')).toHaveValue('2026-12-31')
  })
})

describe('Busqueda: cambios de filtro -> URL', () => {
  it('cambiar el orden actualiza la URL y resetea la página', async () => {
    renderBusqueda('/buscar?q=rock&page=2')
    await screen.findByText(/Evento a/)
    await userEvent.selectOptions(screen.getByLabelText('Ordenar por'), 'likes')
    expect(url()).toContain('orden=likes')
    expect(url()).not.toContain('page=')
    expect(url()).toContain('q=rock')
    await waitFor(() => expect(ultimoFiltro()).toMatchObject({ orden: 'likes' }))
    expect(ultimoFiltro().page).toBeUndefined()
  })

  it('cambiar el tipo de lugar resetea la página y quitarlo lo elimina de la URL', async () => {
    renderBusqueda('/buscar?page=1')
    await screen.findByText(/Evento a/)
    await userEvent.selectOptions(screen.getByLabelText('Tipo de lugar'), 'BAR')
    expect(url()).toContain('tipoLugar=BAR')
    expect(url()).not.toContain('page=')
    await userEvent.selectOptions(screen.getByLabelText('Tipo de lugar'), '')
    expect(url()).not.toContain('tipoLugar')
  })

  it('enviar el texto actualiza q y resetea la página', async () => {
    renderBusqueda('/buscar?q=rock&page=2')
    await screen.findByText(/Evento a/)
    const campo = screen.getByLabelText('Texto')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'jazz{Enter}')
    expect(url()).toContain('q=jazz')
    expect(url()).not.toContain('page=')
  })

  it('el precio máximo se aplica al enviar el formulario', async () => {
    renderBusqueda('/buscar')
    await screen.findByText(/Evento a/)
    await userEvent.type(screen.getByLabelText('Precio máximo'), '3000{Enter}')
    expect(url()).toContain('precioMax=3000')
  })
})

describe('Busqueda: resultados y paginación', () => {
  it('muestra el total y tarjetas enlazadas al evento', async () => {
    renderBusqueda('/buscar')
    const enlace = await screen.findByRole('link', { name: /Evento a/ })
    expect(enlace).toHaveAttribute('href', '/evento/a')
    expect(screen.getByText(/30 resultados/)).toBeInTheDocument()
  })

  it('en la primera página "Anterior" está deshabilitado', async () => {
    renderBusqueda('/buscar')
    await screen.findByText(/Evento a/)
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled()
  })

  it('en la última página "Siguiente" está deshabilitado', async () => {
    renderBusqueda('/buscar?page=2')
    await screen.findByText(/Evento a/)
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled()
  })

  it('Siguiente y Anterior actualizan page en la URL', async () => {
    renderBusqueda('/buscar?q=x')
    await screen.findByText(/Evento a/)
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(url()).toContain('page=1')
    await waitFor(() => expect(ultimoFiltro().page).toBe(1))
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(url()).not.toContain('page=')
  })
})

describe('Busqueda: estados', () => {
  it('muestra carga mientras espera', () => {
    buscarEventos.mockReturnValue(new Promise(() => {}))
    renderBusqueda('/buscar')
    expect(screen.getByText(/Cargando eventos/)).toBeInTheDocument()
  })

  it('muestra el vacío cuando no hay resultados y permite limpiar filtros', async () => {
    buscarEventos.mockResolvedValue({ contenido: [], pagina: 0, tamanio: 12, totalElementos: 0, totalPaginas: 0 })
    renderBusqueda('/buscar?q=zzz&tipoLugar=BAR')
    expect(await screen.findByText(/Hoy está tranqui por acá/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Siguiente' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(url()).toBe('/buscar')
  })

  it('muestra el error y reintenta', async () => {
    buscarEventos.mockRejectedValueOnce(new Error('Error 500 en la petición'))
    renderBusqueda('/buscar')
    expect(await screen.findByText('Error 500 en la petición')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(/Evento a/)).toBeInTheDocument()
  })
})

describe('Busqueda: estado compartido de búsqueda', () => {
  function Estado() {
    return <output data-testid="buscando">{String(useBusqueda().buscando)}</output>
  }

  it('publica el flag de carga y lo limpia al terminar y al desmontar', async () => {
    let resolver
    buscarEventos.mockImplementation(() => new Promise((r) => { resolver = r }))
    const { unmount } = render(
      <MemoryRouter initialEntries={['/buscar?q=rock']}>
        <BusquedaProvider>
          <Busqueda />
          <Estado />
        </BusquedaProvider>
      </MemoryRouter>
    )
    expect(screen.getByTestId('buscando')).toHaveTextContent('true')
    resolver(pagina(0))
    await screen.findByText(/Evento a/)
    await waitFor(() => expect(screen.getByTestId('buscando')).toHaveTextContent('false'))
    unmount()
  })
})
