import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import Header from './Header'

const cambiarLocalidad = vi.fn()
const toggleTheme = vi.fn()
let usuarioActual

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    usuario: usuarioActual,
    autenticado: Boolean(usuarioActual),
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

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

function renderHeader({ ruta = '/', ancho = 1280, isDarkMode = true } = {}) {
  window.innerWidth = ancho
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
      <Ubicacion />
    </MemoryRouter>
  )
}

beforeEach(() => {
  cambiarLocalidad.mockClear()
  toggleTheme.mockClear()
  usuarioActual = { id: 'u1', localidad: 'CAPITAL', roles: ['USER'], fotoPerfil: '' }
})

afterEach(() => {
  window.innerWidth = anchoOriginal
  document.body.style.overflow = ''
})

describe('Header — estado de scroll', () => {
  afterEach(() => {
    window.scrollY = 0
  })

  it('arriba del todo lleva ui-header--arriba y lo pierde al desplazarse', async () => {
    window.scrollY = 0
    const { container } = renderHeader()
    const cabecera = container.querySelector('header')
    expect(cabecera).toHaveClass('ui-header--arriba')
    window.scrollY = 200
    fireEvent.scroll(window)
    await vi.waitFor(() => expect(cabecera).not.toHaveClass('ui-header--arriba'))
    window.scrollY = 0
    fireEvent.scroll(window)
    await vi.waitFor(() => expect(cabecera).toHaveClass('ui-header--arriba'))
  })
})

describe('Header >= 768 px', () => {
  it('el logo es el enlace al inicio (sin botón circular de inicio); localidad visible y un solo buscador', async () => {
    renderHeader({ ruta: '/carrito' })
    expect(screen.queryByRole('button', { name: 'Inicio' })).not.toBeInTheDocument()
    const logo = screen.getByRole('link', { name: /rumble.*inicio/i })
    expect(logo).toHaveAttribute('href', '/')
    await userEvent.click(logo)
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/)
    expect(screen.getByRole('button', { name: /^localidad: capital/i })).toHaveAttribute('aria-haspopup', 'listbox')
    expect(screen.getAllByRole('search')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Buscar' })).not.toBeInTheDocument()
  })

  it('enviar "techno" navega a /buscar?q=techno; codifica y recorta', async () => {
    renderHeader()
    const campo = screen.getByRole('searchbox')
    await userEvent.type(campo, '  rock & roll {Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=rock+%26+roll')
  })

  it('un texto vacío o solo con espacios no navega', async () => {
    renderHeader()
    const campo = screen.getByRole('searchbox')
    await userEvent.type(campo, '{Enter}')
    await userEvent.type(campo, '   {Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/)
  })

  it('cambiar la localidad llama a cambiarLocalidad con el valor elegido', async () => {
    renderHeader()
    await userEvent.click(screen.getByRole('button', { name: /^localidad:/i }))
    await userEvent.click(screen.getByRole('option', { name: 'Maipú' }))
    expect(cambiarLocalidad).toHaveBeenCalledWith('MAIPU')
  })

  it('el avatar (#usuario) abre el desplegable con Perfil, Configuración, tema y Cerrar sesión', async () => {
    const { container } = renderHeader()
    const avatar = container.querySelector('button#usuario')
    expect(avatar).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(avatar)
    expect(avatar).toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: /perfil/i })).toHaveAttribute('href', '/perfil')
    expect(within(menu).getByRole('menuitem', { name: /configuración/i })).toHaveAttribute('href', '/configuracion')
    expect(within(menu).getByRole('menuitem', { name: /cerrar sesión/i })).toBeInTheDocument()
    await userEvent.click(within(menu).getByRole('switch', { name: /tema claro/i }))
    expect(toggleTheme).toHaveBeenCalledTimes(1)
  })

  it('Escape cierra el desplegable y devuelve el foco al avatar', async () => {
    const { container } = renderHeader()
    const avatar = container.querySelector('button#usuario')
    await userEvent.click(avatar)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(avatar).toHaveFocus()
  })

  it('un clic fuera cierra el desplegable', async () => {
    const { container } = renderHeader()
    await userEvent.click(container.querySelector('button#usuario'))
    await userEvent.click(document.body)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('existe una sola campana, enlazada a /notificaciones', () => {
    renderHeader()
    const campanas = screen.getAllByRole('link', { name: 'Notificaciones' })
    expect(campanas).toHaveLength(1)
    expect(campanas[0]).toHaveAttribute('href', '/notificaciones')
  })

  it('anónimo: muestra "Ingresar" y no el avatar', () => {
    usuarioActual = null
    const { container } = renderHeader()
    expect(screen.getByRole('link', { name: 'Ingresar' })).toHaveAttribute('href', '/login')
    expect(container.querySelector('button#usuario')).toBeNull()
  })
})

describe('Header: tratamiento constante', () => {
  it('no cambia de clase al hacer scroll (mismo fondo en scrollY 0 y después)', () => {
    const { container } = renderHeader()
    const antes = container.querySelector('header').className
    window.scrollY = 400
    fireEvent(window, new Event('scroll'))
    expect(container.querySelector('header').className).toBe(antes)
    window.scrollY = 0
  })
})

describe('Header < 768 px', () => {
  const abrirMenu = async (container) => {
    await userEvent.click(container.querySelector('button#usuario'))
    return screen.getByRole('dialog', { name: /menú/i })
  }

  it('"Buscar" despliega el campo con foco y envía a /buscar?q=', async () => {
    renderHeader({ ancho: 375 })
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    const campo = screen.getByRole('searchbox')
    expect(campo).toHaveFocus()
    await userEvent.type(campo, 'techno{Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=techno')
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
  })

  it('no hay botón hamburguesa y el avatar abre el menú con aria-expanded', async () => {
    const { container } = renderHeader({ ancho: 375 })
    expect(screen.queryByRole('button', { name: /abrir menú/i })).not.toBeInTheDocument()
    const avatar = container.querySelector('button#usuario')
    expect(avatar).toHaveAttribute('aria-expanded', 'false')
    const menu = await abrirMenu(container)
    expect(avatar).toHaveAttribute('aria-expanded', 'true')
    expect(document.body.style.overflow).toBe('hidden')
    expect(within(menu).getByRole('button', { name: /^localidad:/i })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Carrito' })).toHaveAttribute('href', '/carrito')
    expect(within(menu).getByRole('link', { name: 'Amigos' })).toHaveAttribute('href', '/amigos')
    expect(within(menu).getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')
  })

  it('cambiar la localidad en el menú llama al mismo handler', async () => {
    const { container } = renderHeader({ ancho: 375 })
    const menu = await abrirMenu(container)
    await userEvent.click(within(menu).getByRole('button', { name: /^localidad:/i }))
    await userEvent.click(screen.getByRole('option', { name: 'Maipú' }))
    expect(cambiarLocalidad).toHaveBeenCalledWith('MAIPU')
  })

  it('el menú tiene el interruptor de tema', async () => {
    const { container } = renderHeader({ ancho: 375 })
    const menu = await abrirMenu(container)
    await userEvent.click(within(menu).getByRole('switch', { name: /tema claro/i }))
    expect(toggleTheme).toHaveBeenCalledTimes(1)
  })

  it('Escape cierra el menú, restablece el scroll del body y devuelve el foco', async () => {
    const { container } = renderHeader({ ancho: 375 })
    await abrirMenu(container)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
    expect(container.querySelector('button#usuario')).toHaveFocus()
  })

  it('al agrandar la ventana a 1024 px el menú se cierra y se restaura el scroll', async () => {
    const { container } = renderHeader({ ancho: 375 })
    await abrirMenu(container)
    window.innerWidth = 1024
    fireEvent(window, new Event('resize'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
  })

  it('un resize que sigue siendo móvil no cierra el menú', async () => {
    const { container } = renderHeader({ ancho: 375 })
    await abrirMenu(container)
    window.innerWidth = 500
    fireEvent(window, new Event('resize'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('no duplica ids con el menú abierto y no hay filas vacías', async () => {
    const { container } = renderHeader({ ancho: 375 })
    const menu = await abrirMenu(container)
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    within(menu).getAllByRole('link').forEach((a) => expect(a.textContent.trim()).not.toBe(''))
    expect(menu.querySelector('a[href="/localidades"]')).toBeNull()
  })

  it('en /buscar el botón "Buscar" del header se oculta (manda el campo de la página)', () => {
    renderHeader({ ancho: 375, ruta: '/buscar?q=rock' })
    expect(screen.queryByRole('button', { name: 'Buscar' })).not.toBeInTheDocument()
  })

  it('anónimo: botón "Ingresar" y sin menú', () => {
    usuarioActual = null
    const { container } = renderHeader({ ancho: 375 })
    expect(screen.getByRole('link', { name: 'Ingresar' })).toBeInTheDocument()
    expect(container.querySelector('button#usuario')).toBeNull()
  })
})

describe('Header: búsqueda sincronizada con ?q= en /buscar (>= 768 px)', () => {
  it('muestra la consulta actual en el campo del header', () => {
    renderHeader({ ruta: '/buscar?q=rock' })
    expect(screen.getByRole('searchbox')).toHaveValue('rock')
  })
})

describe('Header minimalista: marca, chat y carrito', () => {
  afterEach(() => localStorage.clear())
  const siguiente = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

  it('la marca lleva la paleta desde 768 px y en móvil es solo el wordmark; enlace a "/" "Rumble, inicio"', () => {
    for (const [ancho, hayPaleta] of [[1280, true], [768, true], [375, false]]) {
      const { container, unmount } = renderHeader({ ancho })
      expect(container.querySelectorAll('header img[src*="paleta"]')).toHaveLength(hayPaleta ? 1 : 0)
      const marca = screen.getByRole('link', { name: 'Rumble, inicio' })
      expect(marca).toHaveAttribute('href', '/')
      expect(marca).toHaveTextContent('Rumble')
      unmount()
    }
  })

  it('escritorio: chat "Mensajes" a /mensajes justo después de Amigos y antes de la campana', () => {
    renderHeader()
    const amigos = screen.getByRole('link', { name: 'Amigos' })
    const chat = screen.getByRole('link', { name: 'Mensajes' })
    const campana = screen.getByRole('link', { name: 'Notificaciones' })
    expect(chat).toHaveAttribute('href', '/mensajes')
    expect(siguiente(amigos, chat)).toBe(true)
    expect(siguiente(chat, campana)).toBe(true)
  })

  it('el carrito no aparece con el carrito vacío', () => {
    renderHeader()
    expect(screen.queryByRole('link', { name: /^Carrito/ })).not.toBeInTheDocument()
  })

  it.each([
    [[{ publicacionId: 1, tipoEntrada: 'A', cantidad: 3 }], 'Carrito, 3 entradas', '3'],
    [[{ publicacionId: 1, tipoEntrada: 'A', cantidad: 1 }], 'Carrito, 1 entrada', '1'],
  ])('el carrito aparece con ítems, con contador y aria-label', (items, etiqueta, cuenta) => {
    localStorage.setItem('carrito:v1', JSON.stringify(items))
    renderHeader()
    const carrito = screen.getByRole('link', { name: etiqueta })
    expect(carrito).toHaveAttribute('href', '/carrito')
    expect(carrito.querySelector('.ui-contador')).toHaveTextContent(cuenta)
  })

  it('la entrada "Mis planes y carrito" del menú de usuario sigue estando', async () => {
    const { container } = renderHeader()
    await userEvent.click(container.querySelector('button#usuario'))
    expect(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Mis planes y carrito' })).toHaveAttribute('href', '/carrito')
  })

  it('móvil: buscar a la izquierda, wordmark al centro y chat, campana y avatar a la derecha', () => {
    const { container } = renderHeader({ ancho: 375 })
    const buscar = screen.getByRole('button', { name: 'Buscar' })
    const marca = screen.getByRole('link', { name: 'Rumble, inicio' })
    const chat = screen.getByRole('link', { name: 'Mensajes' })
    const campana = screen.getByRole('link', { name: 'Notificaciones' })
    const avatar = container.querySelector('button#usuario')
    expect(siguiente(buscar, marca)).toBe(true)
    expect(siguiente(marca, chat)).toBe(true)
    expect(siguiente(chat, campana)).toBe(true)
    expect(siguiente(campana, avatar)).toBe(true)
    expect(buscar.closest('.ui-header__acciones')).toBeNull()
    expect(chat.closest('.ui-header__acciones')).not.toBeNull()
    expect(screen.queryByRole('link', { name: 'Amigos' })).not.toBeInTheDocument()
  })

  it('móvil anónimo: buscar, wordmark e "Ingresar"; sin chat ni campana', () => {
    usuarioActual = null
    renderHeader({ ancho: 360 })
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ingresar' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Mensajes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Notificaciones' })).not.toBeInTheDocument()
  })

  it('móvil en /buscar: no hay botón Buscar pero el wordmark sigue en su columna central', () => {
    const { container } = renderHeader({ ancho: 375, ruta: '/buscar?q=x' })
    expect(screen.queryByRole('button', { name: 'Buscar' })).not.toBeInTheDocument()
    const hijos = [...container.querySelector('header').children]
    expect(hijos).toHaveLength(3)
    expect(hijos[1]).toHaveClass('ui-header__marca')
  })
})
