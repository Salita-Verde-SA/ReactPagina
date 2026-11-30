import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ buscarEventos: vi.fn() }))
vi.mock('../services/busquedaService', () => ({ buscarTodo: vi.fn() }))
vi.mock('../services/lugaresService', () => ({ listarLugares: vi.fn() }))
vi.mock('../services/UserService', () => ({ UserService: { buscar: vi.fn() } }))
vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../hooks/useLocalidad', () => {
  const localidades = [
    { id: 'CAPITAL', nombre: 'Capital' },
    { id: 'MAIPU', nombre: 'Maipú' },
  ]
  return {
    LOCALIDADES: localidades,
    useLocalidad: () => ({ localidadSeleccionada: 'CAPITAL', localidadActual: localidades[0], localidades }),
  }
})
vi.mock('../utils/localidades', () => {
  const localidades = [
    { id: 'CAPITAL', nombre: 'Capital' },
    { id: 'MAIPU', nombre: 'Maipú' },
  ]
  return {
    LOCALIDADES: localidades,
    useLocalidad: () => ({ localidadSeleccionada: 'CAPITAL', localidadActual: localidades[0], localidades }),
  }
})

import { buscarEventos } from '../services/eventosService'
import { buscarTodo } from '../services/busquedaService'
import { listarLugares } from '../services/lugaresService'
import { UserService } from '../services/UserService'
import { useAuth } from '../hooks/useAuth'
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

const ultimoFiltro = () => buscarEventos.mock.calls.filter(([f]) => f.size !== 1).at(-1)[0]
const url = () => screen.getByTestId('ubicacion').textContent

beforeEach(() => {
  buscarEventos.mockReset()
  buscarEventos.mockImplementation(async (filtros) => pagina(filtros.page ?? 0))
  buscarTodo.mockReset()
  buscarTodo.mockResolvedValue({
    eventos: [{ id: 'e1', titulo: 'Techno Fest', fecha: '2026-12-05T22:00:00', lugarNombre: 'Nikki', imagen: '' }],
    lugares: [{ id: 'l1', nombre: 'Nikki', tipo: 'BOLICHE', localidad: 'CAPITAL', foto: null }],
    personas: [{ id: 'u1', username: 'ana', nombre: 'Ana', privada: true }],
  })
  listarLugares.mockReset()
  listarLugares.mockResolvedValue({ contenido: [{ id: 'l1', nombre: 'Nikki', tipo: 'BOLICHE', localidad: 'CAPITAL', fotos: [] }], pagina: 0, totalPaginas: 1 })
  UserService.buscar.mockReset()
  UserService.buscar.mockResolvedValue({ contenido: [{ id: 'u1', username: 'ana', nombre: 'Ana', privada: false }], pagina: 0, totalPaginas: 1 })
  useAuth.mockReturnValue({ autenticado: true })
})

describe('Busqueda: filtros a pedido', () => {
  it('no renderiza la grilla de filtros por defecto', async () => {
    renderBusqueda()
    await screen.findByText(/Evento a/)
    for (const etiqueta of ['Tipo de lugar', 'Género', 'Localidad', 'Desde', 'Hasta', 'Precio máximo']) {
      expect(screen.queryByLabelText(etiqueta)).toBeNull()
    }
    expect(screen.queryByRole('button', { name: 'Buscar' })).toBeNull()
    const boton = screen.getByRole('button', { name: 'Filtros' })
    expect(boton).toHaveAttribute('aria-haspopup', 'dialog')
    expect(boton).toHaveAttribute('aria-expanded', 'false')
  })

  it('el botón Filtros abre la hoja existente', async () => {
    renderBusqueda()
    await screen.findByText(/Evento a/)
    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }))
    const hoja = await screen.findByRole('dialog', { name: 'Filtros' })
    expect(within(hoja).getByRole('button', { name: 'Bares' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filtros', expanded: true })).toBeInTheDocument()
  })

  it('aplicar desde la hoja actualiza la URL, muestra el chip y el contador', async () => {
    renderBusqueda('/buscar?q=rock&page=2&tipo=eventos')
    await screen.findByText(/Evento a/)
    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }))
    const hoja = await screen.findByRole('dialog', { name: 'Filtros' })
    await userEvent.click(within(hoja).getByRole('button', { name: 'Bares' }))
    await userEvent.click(within(hoja).getByRole('button', { name: /^Ver / }))
    expect(url()).toContain('tipoLugar=BAR')
    expect(url()).toContain('q=rock')
    expect(url()).not.toContain('page=')
    expect(await screen.findByRole('button', { name: 'Quitar filtro Bares' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filtros, 1 activo' })).toBeInTheDocument()
    await waitFor(() => expect(ultimoFiltro()).toMatchObject({ q: 'rock', tipoLugar: 'BAR' }))
  })

  it('quitar un chip actualiza la URL y desaparece; "Limpiar" quita todos conservando q', async () => {
    renderBusqueda('/buscar?q=rock&tipoLugar=BAR&genero=cerveceria&precioMax=5000&page=1&tipo=eventos')
    await screen.findByText(/Evento a/)
    expect(screen.getByRole('button', { name: 'Filtros, 3 activos' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar filtro Hasta $5000' }))
    expect(url()).not.toContain('precioMax')
    expect(url()).not.toContain('page=')
    expect(screen.queryByRole('button', { name: 'Quitar filtro Hasta $5000' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }))
    expect(url()).toBe('/buscar?q=rock&tipo=eventos')
    expect(screen.queryByRole('group', { name: 'Filtros activos' })).toBeNull()
  })

  it('el orden es un desplegable compacto que actualiza la URL y resetea la página', async () => {
    renderBusqueda('/buscar?q=rock&page=2&tipo=eventos')
    await screen.findByText(/Evento a/)
    await userEvent.click(screen.getByRole('button', { name: /Ordenar por/ }))
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Más likeados' }))
    expect(url()).toContain('orden=likes')
    expect(url()).not.toContain('page=')
    expect(url()).toContain('q=rock')
    await waitFor(() => expect(ultimoFiltro()).toMatchObject({ orden: 'likes' }))
    expect(screen.getByRole('button', { name: 'Ordenar por: Más likeados' })).toBeInTheDocument()
  })
})

describe('Busqueda: URL -> consulta', () => {
  it('la petición incluye q, tipoLugar y page de la URL (tipo=eventos)', async () => {
    renderBusqueda('/buscar?q=rock&tipoLugar=BAR&page=2&tipo=eventos')
    await screen.findByText(/Evento a/)
    expect(ultimoFiltro()).toMatchObject({ q: 'rock', tipoLugar: 'BAR', page: 2 })
    expect(ultimoFiltro()).not.toHaveProperty('tipo')
  })

  it('la localidad por defecto es la actual del contexto; una de la URL gana; TODAS no envía localidad', async () => {
    const { unmount } = renderBusqueda('/buscar')
    await screen.findByText(/Evento a/)
    expect(ultimoFiltro().localidad).toBe('CAPITAL')
    unmount()
    const segundo = renderBusqueda('/buscar?localidad=MAIPU')
    await screen.findByText(/Evento a/)
    expect(ultimoFiltro().localidad).toBe('MAIPU')
    segundo.unmount()
    renderBusqueda('/buscar?localidad=TODAS')
    await screen.findByText(/Evento a/)
    expect(ultimoFiltro()).not.toHaveProperty('localidad')
  })

  it('enviar el texto actualiza q y resetea la página', async () => {
    renderBusqueda('/buscar?q=rock&page=2&tipo=eventos')
    await screen.findByText(/Evento a/)
    const campo = screen.getByLabelText('Texto')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'jazz{Enter}')
    expect(url()).toContain('q=jazz')
    expect(url()).toContain('tipo=eventos')
    expect(url()).not.toContain('page=')
  })
})

describe('Busqueda: pestañas por tipo', () => {
  it('muestra Todo | Eventos | Lugares | Personas y marca la activa', async () => {
    renderBusqueda('/buscar?q=ni&tipo=lugares')
    await screen.findByText('Nikki')
    const pestanas = screen.getAllByRole('tab').map((t) => t.textContent)
    expect(pestanas).toEqual(['Todo', 'Eventos', 'Lugares', 'Personas'])
    expect(screen.getByRole('tab', { name: 'Lugares' })).toHaveAttribute('aria-selected', 'true')
  })

  it('cambiar de pestaña escribe tipo en la URL y conserva q; el botón Filtros solo está en Eventos', async () => {
    renderBusqueda('/buscar?q=ana')
    await screen.findByText('Techno Fest')
    expect(screen.queryByRole('button', { name: 'Filtros' })).toBeNull()
    await userEvent.click(screen.getByRole('tab', { name: 'Personas' }))
    expect(url()).toContain('tipo=personas')
    expect(url()).toContain('q=ana')
    expect(screen.queryByRole('button', { name: 'Filtros' })).toBeNull()
    expect(await screen.findByText('@ana')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Eventos' }))
    expect(screen.getByRole('button', { name: 'Filtros' })).toBeInTheDocument()
  })

  it('"Todo" con texto muestra secciones con su marca de tipo y "Ver todos" cambia de pestaña', async () => {
    renderBusqueda('/buscar?q=ni&tipo=todo')
    expect(await screen.findByRole('heading', { name: 'Personas' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Lugares' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Eventos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Lugar: Nikki/ })).toHaveAttribute('href', '/lugar/l1')
    expect(screen.getByRole('link', { name: /Persona: Ana, @ana, cuenta privada/ })).toHaveAttribute('href', '/perfil/ana')
    await userEvent.click(screen.getByRole('button', { name: /Ver todos los resultados de lugares/ }))
    expect(url()).toContain('tipo=lugares')
  })

  it('un tipo desconocido se comporta como todo', async () => {
    renderBusqueda('/buscar?q=ni&tipo=xyz')
    expect(await screen.findByRole('heading', { name: 'Lugares' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Todo' })).toHaveAttribute('aria-selected', 'true')
  })

  it('"Todo" sin texto es el listado de eventos con filtros', async () => {
    renderBusqueda('/buscar?tipoLugar=BAR')
    await screen.findByText(/Evento a/)
    expect(buscarTodo).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Filtros, 1 activo' })).toBeInTheDocument()
  })

  it('Personas sin sesión invita a iniciar sesión y no consulta', async () => {
    useAuth.mockReturnValue({ autenticado: false })
    renderBusqueda('/buscar?q=ana&tipo=personas')
    expect(await screen.findByText('Iniciá sesión para buscar personas.')).toBeInTheDocument()
    expect(UserService.buscar).not.toHaveBeenCalled()
  })

  it('Lugares y Personas con menos de 2 letras piden más texto sin consultar', async () => {
    renderBusqueda('/buscar?q=a&tipo=lugares')
    expect(await screen.findByText('Escribí al menos 2 letras para buscar lugares.')).toBeInTheDocument()
    expect(listarLugares).not.toHaveBeenCalled()
  })
})

describe('Busqueda: resultados y paginación', () => {
  it('muestra el total y tarjetas enlazadas al evento', async () => {
    renderBusqueda('/buscar')
    const enlace = await screen.findByRole('link', { name: /Evento a/ })
    expect(enlace).toHaveAttribute('href', '/evento/a')
    expect(screen.getByText(/30 resultados/)).toBeInTheDocument()
  })

  it('en la primera página "Anterior" está deshabilitado y en la última "Siguiente"', async () => {
    const { unmount } = renderBusqueda('/buscar')
    await screen.findByText(/Evento a/)
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled()
    unmount()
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

  it('muestra el vacío y permite limpiar filtros', async () => {
    buscarEventos.mockResolvedValue({ contenido: [], pagina: 0, tamanio: 12, totalElementos: 0, totalPaginas: 0 })
    renderBusqueda('/buscar?q=zzz&tipoLugar=BAR&tipo=eventos')
    expect(await screen.findByText(/Hoy está tranqui por acá/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Siguiente' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(url()).toBe('/buscar?q=zzz&tipo=eventos')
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
      <MemoryRouter initialEntries={['/buscar?q=rock&tipo=eventos']}>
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
