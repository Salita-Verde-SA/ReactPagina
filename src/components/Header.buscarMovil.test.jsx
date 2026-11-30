import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, BrowserRouter, useLocation } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/busquedaService', () => ({ buscarTodo: vi.fn() }))
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ usuario: { id: 'u1', localidad: 'CAPITAL', roles: ['USER'], fotoPerfil: '' }, autenticado: true, logout: vi.fn() }),
}))
vi.mock('../hooks/useLocalidad', () => ({
  LOCALIDADES: [{ id: 'CAPITAL', nombre: 'Capital' }],
  useLocalidad: () => ({
    localidadSeleccionada: 'CAPITAL',
    localidades: [{ id: 'CAPITAL', nombre: 'Capital' }],
    cambiarLocalidad: vi.fn(),
    cargando: false,
  }),
}))
vi.mock('../utils/localidades', () => ({
  LOCALIDADES: [{ id: 'CAPITAL', nombre: 'Capital' }],
  useLocalidad: () => ({
    localidadSeleccionada: 'CAPITAL',
    localidades: [{ id: 'CAPITAL', nombre: 'Capital' }],
    cambiarLocalidad: vi.fn(),
    cargando: false,
  }),
}))

import { buscarTodo } from '../services/busquedaService'
import { within } from '@testing-library/react'
import Header from './Header'

const RESULTADOS = {
  personas: [{ id: 'u2', username: 'ana', nombre: 'Ana Pérez', fotoPerfil: '', privada: false }],
  lugares: [{ id: 'l1', nombre: 'Anabella Bar', tipo: 'BAR', localidad: 'CAPITAL', foto: null }],
  eventos: [{ id: 'e1', titulo: 'Anoche Fest', fecha: '2026-12-05T22:00:00', lugarNombre: 'Nikki', imagen: '' }],
}

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

const anchoOriginal = window.innerWidth
const matchMediaOriginal = window.matchMedia

function renderHeader({ ruta = '/', ancho = 375 } = {}) {
  window.innerWidth = ancho
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Header isDarkMode toggleTheme={vi.fn()} />
      <Ubicacion />
    </MemoryRouter>
  )
}

const barra = () => screen.getByRole('navigation', { name: 'Barra inferior' })
const lupa = () => within(barra()).getByRole('button', { name: 'Buscar' })
const cabecera = (c) => c.querySelector('header')

beforeEach(() => {
  buscarTodo.mockReset()
  buscarTodo.mockResolvedValue(RESULTADOS)
})
afterEach(() => {
  window.innerWidth = anchoOriginal
  window.matchMedia = matchMediaOriginal
  window.scrollY = 0
})

describe('Header móvil: buscador en línea que entra desde la izquierda', () => {
  it('colapsado: la lupa anuncia aria-expanded=false y el campo no es accesible', () => {
    const { container } = renderHeader()
    expect(lupa()).toHaveAttribute('aria-expanded', 'false')
    expect(cabecera(container)).not.toHaveClass('ui-header--buscando')
    expect(screen.queryByRole('search')).toBeNull()
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('tocar la lupa expande dentro del header SIN enfocar el campo (no abre el teclado); tocar el campo lo enfoca', async () => {
    const { container } = renderHeader()
    await userEvent.click(lupa())
    const h = cabecera(container)
    expect(h).toHaveClass('ui-header--buscando')
    const campo = screen.getByRole('combobox')
    expect(campo).not.toHaveFocus()
    await userEvent.click(campo)
    expect(campo).toHaveFocus()
    expect(h.contains(campo)).toBe(true)
    expect(container.querySelector('.ui-header__buscar')).toBeNull()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
    expect(lupa()).toHaveAttribute('aria-expanded', 'true')
  })

  it('"Cancelar" colapsa y devuelve el foco a la lupa', async () => {
    const { container } = renderHeader()
    await userEvent.click(lupa())
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(cabecera(container)).not.toHaveClass('ui-header--buscando')
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(lupa()).toHaveFocus()
  })

  it('Escape colapsa y devuelve el foco a la lupa', async () => {
    const { container } = renderHeader()
    await userEvent.click(lupa())
    await userEvent.keyboard('{Escape}')
    expect(cabecera(container)).not.toHaveClass('ui-header--buscando')
    expect(lupa()).toHaveFocus()
  })

  it('con el panel de resultados abierto, el primer Escape lo cierra y el segundo colapsa el buscador', async () => {
    const { container } = renderHeader()
    await userEvent.click(lupa())
    await userEvent.type(screen.getByRole('combobox'), 'an')
    await screen.findByRole('listbox', { name: 'Resultados de búsqueda' })
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(cabecera(container)).toHaveClass('ui-header--buscando')
    await userEvent.keyboard('{Escape}')
    expect(cabecera(container)).not.toHaveClass('ui-header--buscando')
  })

  it('los resultados (Personas, Lugares, Eventos) salen en un panel de ancho completo bajo el header', async () => {
    renderHeader()
    await userEvent.click(lupa())
    await userEvent.type(screen.getByRole('combobox'), 'ana')
    const lista = await screen.findByRole('listbox', { name: 'Resultados de búsqueda' })
    const panel = lista.closest('.ui-universal')
    expect(panel).toHaveClass('ui-universal--completo')
    expect(panel).toHaveStyle({ left: '0px' })
    expect(panel.style.width).toBe('375px')
    ;['Personas', 'Lugares', 'Eventos'].forEach((t) => expect(screen.getByText(t)).toBeInTheDocument())
  })

  it('elegir un resultado navega y colapsa el buscador', async () => {
    const { container } = renderHeader()
    await userEvent.click(lupa())
    await userEvent.type(screen.getByRole('combobox'), 'ana')
    await userEvent.click(await screen.findByRole('option', { name: /Anabella/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/lugar/l1')
    await waitFor(() => expect(cabecera(container)).not.toHaveClass('ui-header--buscando'))
  })

  it('Enter con texto envía a /buscar y colapsa', async () => {
    const { container } = renderHeader()
    await userEvent.click(lupa())
    await userEvent.type(screen.getByRole('combobox'), 'techno{Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=techno')
    expect(cabecera(container)).not.toHaveClass('ui-header--buscando')
  })

  it('con el buscador expandido el header no se oculta al bajar', async () => {
    const { container } = renderHeader()
    await userEvent.click(lupa())
    window.scrollY = 300
    fireEvent.scroll(window)
    await new Promise((r) => setTimeout(r, 50))
    expect(cabecera(container)).not.toHaveClass('ui-header--oculto')
  })

  it('con movimiento reducido el header lleva la clase que anula la animación', () => {
    window.matchMedia = (q) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
    const { container } = renderHeader()
    expect(cabecera(container)).toHaveClass('ui-header--sin-movimiento')
  })

  it('sin movimiento reducido no lleva esa clase', () => {
    const { container } = renderHeader()
    expect(cabecera(container)).not.toHaveClass('ui-header--sin-movimiento')
  })

  it('en escritorio no hay lupa ni "Cancelar"', () => {
    renderHeader({ ancho: 1280 })
    expect(screen.queryByRole('button', { name: 'Buscar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull()
  })

  it('la barra inferior tiene 5 ítems en orden: Inicio, Buscar, Mensajes, Carrito y Tu perfil; la lupa ya no está en el header', () => {
    const { container } = renderHeader()
    const items = [...barra().querySelectorAll('.ui-barra-inferior__item')]
    expect(items).toHaveLength(5)
    expect(items.map((i) => i.getAttribute('aria-label'))).toEqual(['Inicio', 'Buscar', 'Mensajes', 'Carrito', 'Tu perfil'])
    expect(within(cabecera(container)).queryByRole('button', { name: 'Buscar' })).toBeNull()
  })

  it('en reposo el header es marca centrada + campana, con la columna izquierda vacía', () => {
    const { container } = renderHeader()
    const h = cabecera(container)
    expect(h.querySelector('.ui-header__izq').children).toHaveLength(0)
    expect(within(h).getByRole('link', { name: 'Rumble, inicio' })).toBeInTheDocument()
    expect(within(h).getByRole('link', { name: /Notificaciones/ })).toBeInTheDocument()
  })

  it('Buscar en la barra inferior queda activo mientras se busca y volver a tocarlo restaura el header', async () => {
    const { container } = renderHeader()
    expect(lupa()).not.toHaveClass('ui-barra-inferior__item--activo')
    await userEvent.click(lupa())
    expect(lupa()).toHaveClass('ui-barra-inferior__item--activo')
    expect(lupa()).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(lupa())
    expect(cabecera(container)).not.toHaveClass('ui-header--buscando')
    expect(lupa()).not.toHaveClass('ui-barra-inferior__item--activo')
  })

  it('si el header estaba oculto por el scroll, tocar Buscar lo fuerza visible', async () => {
    const { container } = renderHeader()
    window.scrollY = 300
    fireEvent.scroll(window)
    await waitFor(() => expect(cabecera(container)).toHaveClass('ui-header--oculto'))
    await userEvent.click(lupa())
    expect(cabecera(container)).not.toHaveClass('ui-header--oculto')
    expect(cabecera(container)).toHaveClass('ui-header--buscando')
  })

  it('el campo del header móvil es en línea y limpiable (× con texto)', async () => {
    renderHeader()
    await userEvent.click(lupa())
    expect(screen.getByRole('search')).toHaveClass('ui-buscador--linea')
    await userEvent.type(screen.getByRole('combobox'), 'ab')
    await userEvent.click(screen.getByRole('button', { name: 'Borrar búsqueda' }))
    expect(screen.getByRole('combobox')).toHaveValue('')
  })

  it('con teclado (Enter en la lupa) el campo sí recibe el foco', async () => {
    renderHeader()
    lupa().focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('combobox')).toHaveFocus()
  })

  it('en /buscar, Buscar de la barra lleva al campo de la página sin abrir el teclado y no abre el del header', async () => {
    const { container } = renderHeader({ ruta: '/buscar?q=x' })
    const campoPagina = document.createElement('input')
    campoPagina.type = 'search'
    campoPagina.setAttribute('data-campo-pagina', '')
    document.body.appendChild(campoPagina)
    campoPagina.scrollIntoView = vi.fn()
    await userEvent.click(lupa())
    expect(cabecera(container)).not.toHaveClass('ui-header--buscando')
    expect(campoPagina).not.toHaveFocus()
    expect(campoPagina.scrollIntoView).toHaveBeenCalled()
    campoPagina.remove()
  })

  describe('botón "atrás" con el buscador abierto', () => {
    it('abrir agrega un marcador al historial y popstate lo cierra sin navegar', async () => {
      const push = vi.spyOn(window.history, 'pushState')
      const { container } = renderHeader({ ruta: '/' })
      await userEvent.click(lupa())
      expect(push).toHaveBeenCalledWith(expect.objectContaining({ buscadorAbierto: true }), '')
      act(() => {
        window.history.replaceState({}, '')
        window.dispatchEvent(new PopStateEvent('popstate'))
      })
      expect(cabecera(container)).not.toHaveClass('ui-header--buscando')
      expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/)
      push.mockRestore()
    })

    it('Cancelar retira el marcador con history.back()', async () => {
      const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})
      renderHeader()
      await userEvent.click(lupa())
      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
      expect(back).toHaveBeenCalledTimes(1)
      back.mockRestore()
    })

    it('elegir un resultado (BrowserRouter real) reemplaza el marcador: no llama history.back() ni deja una entrada extra', async () => {
      window.history.replaceState({}, '', '/')
      window.innerWidth = 375
      const largo = window.history.length
      const back = vi.spyOn(window.history, 'back')
      render(
        <BrowserRouter>
          <Header isDarkMode toggleTheme={vi.fn()} />
          <Ubicacion />
        </BrowserRouter>
      )
      await userEvent.click(lupa())
      expect(window.history.length).toBe(largo + 1)
      await userEvent.type(screen.getByRole('combobox'), 'ana')
      await userEvent.click(await screen.findByRole('option', { name: /Anabella/ }))
      expect(screen.getByTestId('ubicacion')).toHaveTextContent('/lugar/l1')
      expect(back).not.toHaveBeenCalled()
      expect(window.history.length).toBe(largo + 1)
      expect(window.history.state.buscadorAbierto).toBeUndefined()
      back.mockRestore()
    })
  })
})
