import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import Header from './Header'

const cambiarLocalidad = vi.fn()
const toggleTheme = vi.fn()

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    usuario: { id: 'u1', localidad: 'CAPITAL', roles: ["USER"], fotoPerfil: '' },
    autenticado: true,
    logout: vi.fn(),
  }),
}))

vi.mock('../context/LocalidadContext', () => ({
  useLocalidad: () => ({
    localidadSeleccionada: 'CAPITAL',
    localidades: [
      { id: 'CAPITAL', nombre: 'Capital' },
      { id: 'MAIPU', nombre: 'Maipú' },
    ],
    cambiarLocalidad,
    cargando: false,
  }),
}))

const anchoOriginal = window.innerWidth

function renderHeader() {
  const utils = render(
    <MemoryRouter>
      <Header isDarkMode={true} toggleTheme={toggleTheme} />
    </MemoryRouter>
  )
  const abrirMenu = async () => {
    await userEvent.click(utils.container.querySelector('.menu-hamburguesa'))
    return document.querySelector('.menu-hamburguesa-contenedor')
  }
  return { ...utils, abrirMenu }
}

beforeEach(() => {
  cambiarLocalidad.mockClear()
  toggleTheme.mockClear()
  window.innerWidth = 375
})

afterEach(() => {
  window.innerWidth = anchoOriginal
  document.body.style.overflow = ''
})

describe('Header: menú hamburguesa móvil', () => {
  it('contiene un buscador y un selector de Localidad al abrirse', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    expect(menu.style.display).toBe('flex')
    expect(within(menu).getByRole('searchbox')).toBeInTheDocument()
    expect(within(menu).getByRole('combobox')).toBeInTheDocument()
  })

  it('cambiar la localidad en el menú llama a cambiarLocalidad con el valor elegido', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    await userEvent.selectOptions(within(menu).getByRole('combobox'), 'MAIPU')
    expect(cambiarLocalidad).toHaveBeenCalledWith('MAIPU')
  })

  it('cambiar la localidad en la barra sigue llamando al mismo handler', async () => {
    const { container } = renderHeader()
    const selectBarra = container.querySelector('.header-izquierda select')
    await userEvent.selectOptions(selectBarra, 'MAIPU')
    expect(cambiarLocalidad).toHaveBeenCalledWith('MAIPU')
  })

  it('el menú tiene su propio interruptor de tema que usa toggleTheme', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    await userEvent.click(within(menu).getByRole('checkbox'))
    expect(toggleTheme).toHaveBeenCalledTimes(1)
  })

  it('no duplica ids entre la barra y el menú', async () => {
    const { abrirMenu } = renderHeader()
    await abrirMenu()
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('Escape cierra el menú y restablece el scroll del body', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    expect(document.body.style.overflow).toBe('hidden')
    await userEvent.keyboard('{Escape}')
    expect(menu.style.display).toBe('none')
    expect(document.body.style.overflow).toBe('')
  })

  it('al agrandar la ventana a 1024 px el menú se cierra', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    window.innerWidth = 1024
    fireEvent(window, new Event('resize'))
    expect(menu.style.display).toBe('none')
    expect(document.body.style.overflow).toBe('')
  })

  it('un resize que sigue siendo móvil no cierra el menú', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    window.innerWidth = 500
    fireEvent(window, new Event('resize'))
    expect(menu.style.display).toBe('flex')
  })
})

describe('Header: el botón de notificaciones', () => {
  it('existe una sola campana en la barra', () => {
    renderHeader()
    expect(screen.getAllByTitle('Notificaciones')).toHaveLength(1)
  })
})

describe('Header: enlaces del menú móvil', () => {
  it('no tiene el enlace "Localidad" (el selector ya está arriba)', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    expect(menu.querySelector('a[href="/localidades"]')).toBeNull()
    expect(within(menu).queryByRole('link', { name: /^localidad$/i })).toBeNull()
    expect(within(menu).getByRole('combobox', { name: /localidad/i })).toBeInTheDocument()
  })

  it('no deja filas vacías: todos los menu-item tienen texto', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    const items = [...menu.querySelectorAll('.menu-item')]
    expect(items.length).toBeGreaterThan(0)
    items.forEach((item) => expect(item.textContent.trim()).not.toBe(''))
  })

  it('entre Carrito y Perfil hay un único separador con clase CSS (sin estilos inline)', async () => {
    const { abrirMenu } = renderHeader()
    const menu = await abrirMenu()
    const carrito = within(menu).getByRole('link', { name: 'Carrito' })
    const separador = carrito.nextElementSibling
    expect(separador.tagName).toBe('HR')
    expect(separador).toHaveClass('menu-separador')
    expect(separador.getAttribute('style')).toBeNull()
    expect(separador.nextElementSibling).toHaveTextContent('Perfil')
  })
})

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

function renderConUbicacion() {
  const utils = render(
    <MemoryRouter initialEntries={['/']}>
      <Header isDarkMode={true} toggleTheme={toggleTheme} />
      <Ubicacion />
    </MemoryRouter>
  )
  return utils
}

describe('Header: buscador', () => {
  it('es un formulario de búsqueda: enviar "techno" en la barra navega a /buscar?q=techno', async () => {
    const { container } = renderConUbicacion()
    const barra = container.querySelector('header form[role="search"]')
    expect(barra).not.toBeNull()
    await userEvent.type(within(barra).getByRole('searchbox'), 'techno{Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=techno')
  })

  it('codifica el texto y recorta espacios', async () => {
    const { container } = renderConUbicacion()
    const barra = container.querySelector('header form[role="search"]')
    await userEvent.type(within(barra).getByRole('searchbox'), '  rock & roll {Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=rock+%26+roll')
  })

  it('un texto vacío o solo con espacios no navega', async () => {
    const { container } = renderConUbicacion()
    const barra = container.querySelector('header form[role="search"]')
    const campo = within(barra).getByRole('searchbox')
    await userEvent.type(campo, '{Enter}')
    await userEvent.type(campo, '   {Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/)
  })

  it('en el menú móvil navega y cierra el menú', async () => {
    window.innerWidth = 375
    const { container } = renderConUbicacion()
    await userEvent.click(container.querySelector('.menu-hamburguesa'))
    const menu = document.querySelector('.menu-hamburguesa-contenedor')
    expect(menu.style.display).toBe('flex')
    await userEvent.type(within(menu).getByRole('searchbox'), 'techno{Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=techno')
    expect(menu.style.display).toBe('none')
    expect(document.body.style.overflow).toBe('')
  })

  it('en el menú móvil un texto vacío no navega ni cierra el menú', async () => {
    window.innerWidth = 375
    const { container } = renderConUbicacion()
    await userEvent.click(container.querySelector('.menu-hamburguesa'))
    const menu = document.querySelector('.menu-hamburguesa-contenedor')
    await userEvent.type(within(menu).getByRole('searchbox'), '{Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/)
    expect(menu.style.display).toBe('flex')
  })
})
