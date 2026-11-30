import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import Header from './Header'

const cambiarLocalidad = vi.fn()
const toggleTheme = vi.fn()
let usuarioActual

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    usuario: usuarioActual,
    autenticado: Boolean(usuarioActual),
    logout: vi.fn(),
  }),
}))

vi.mock('../hooks/useLocalidad', () => ({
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
    const campo = screen.getByRole('combobox')
    await userEvent.type(campo, '  rock & roll {Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=rock+%26+roll')
  })

  it('un texto vacío o solo con espacios no navega', async () => {
    renderHeader()
    const campo = screen.getByRole('combobox')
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
  // En el celular el menú de cuenta se abre desde la hamburguesa del header, que solo aparece en /perfil
  const abrirMenu = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Menú de tu cuenta' }))
    return screen.getByRole('dialog', { name: /menú/i })
  }

  it('"Buscar" despliega el campo sin abrir el teclado; al tocarlo y escribir envía a /buscar?q=', async () => {
    renderHeader({ ancho: 375 })
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    const campo = screen.getByRole('combobox')
    expect(campo).not.toHaveFocus()
    await userEvent.type(campo, 'techno{Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=techno')
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
  })

  it('fuera del perfil no hay hamburguesa; en /perfil la hamburguesa abre el menú con aria-expanded', async () => {
    const { unmount } = renderHeader({ ancho: 375 })
    expect(screen.queryByRole('button', { name: 'Menú de tu cuenta' })).not.toBeInTheDocument()
    unmount()
    renderHeader({ ancho: 375, ruta: '/perfil' })
    const hamburguesa = screen.getByRole('button', { name: 'Menú de tu cuenta' })
    expect(hamburguesa).toHaveAttribute('aria-expanded', 'false')
    const menu = await abrirMenu()
    expect(hamburguesa).toHaveAttribute('aria-expanded', 'true')
    expect(document.body.style.overflow).toBe('hidden')
    expect(within(menu).getByRole('button', { name: /^localidad:/i })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Carrito' })).toHaveAttribute('href', '/carrito')
    expect(within(menu).getByRole('link', { name: 'Amigos' })).toHaveAttribute('href', '/amigos')
    expect(within(menu).getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')
  })

  it('el menú móvil no repite Perfil (el avatar de la barra ya lleva ahí)', async () => {
    renderHeader({ ancho: 375, ruta: '/perfil' })
    const menu = await abrirMenu()
    expect(within(menu).queryByRole('link', { name: 'Perfil' })).toBeNull()
    expect(within(menu).getByRole('link', { name: 'Calendario' })).toHaveAttribute('href', '/calendario')
  })

  it('cambiar la localidad en el menú llama al mismo handler', async () => {
    renderHeader({ ancho: 375, ruta: '/perfil' })
    const menu = await abrirMenu()
    await userEvent.click(within(menu).getByRole('button', { name: /^localidad:/i }))
    await userEvent.click(screen.getByRole('option', { name: 'Maipú' }))
    expect(cambiarLocalidad).toHaveBeenCalledWith('MAIPU')
  })

  it('el menú tiene el interruptor de tema', async () => {
    renderHeader({ ancho: 375, ruta: '/perfil' })
    const menu = await abrirMenu()
    await userEvent.click(within(menu).getByRole('switch', { name: /tema claro/i }))
    expect(toggleTheme).toHaveBeenCalledTimes(1)
  })

  it('Escape cierra el menú, restablece el scroll del body y devuelve el foco', async () => {
    renderHeader({ ancho: 375, ruta: '/perfil' })
    await abrirMenu()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
    expect(screen.getByRole('button', { name: 'Menú de tu cuenta' })).toHaveFocus()
  })

  it('al agrandar la ventana a 1024 px el menú se cierra y se restaura el scroll', async () => {
    renderHeader({ ancho: 375, ruta: '/perfil' })
    await abrirMenu()
    window.innerWidth = 1024
    fireEvent(window, new Event('resize'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
  })

  it('un resize que sigue siendo móvil no cierra el menú', async () => {
    renderHeader({ ancho: 375, ruta: '/perfil' })
    await abrirMenu()
    window.innerWidth = 500
    fireEvent(window, new Event('resize'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('no duplica ids con el menú abierto y no hay filas vacías', async () => {
    renderHeader({ ancho: 375, ruta: '/perfil' })
    const menu = await abrirMenu()
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    within(menu).getAllByRole('link').forEach((a) => expect(a.textContent.trim()).not.toBe(''))
    expect(menu.querySelector('a[href="/localidades"]')).toBeNull()
  })

  it('en /buscar el header no despliega su propio campo (manda el campo de la página)', () => {
    const { container } = renderHeader({ ancho: 375, ruta: '/buscar?q=rock' })
    expect(container.querySelector('.ui-header__buscador-movil')).toBeNull()
    expect(within(container.querySelector('header')).queryByRole('button', { name: 'Buscar' })).not.toBeInTheDocument()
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
    expect(screen.getByRole('combobox')).toHaveValue('rock')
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

  it('móvil: wordmark al centro y solo la campana a la derecha; buscar, chat, carrito y perfil van en la barra inferior', () => {
    const { container } = renderHeader({ ancho: 375 })
    const cabecera = container.querySelector('header')
    const marca = screen.getByRole('link', { name: 'Rumble, inicio' })
    const campana = screen.getByRole('link', { name: 'Notificaciones' })
    expect(siguiente(marca, campana)).toBe(true)
    expect(within(cabecera).queryByRole('button', { name: 'Buscar' })).toBeNull()
    expect(campana.closest('.ui-header__acciones')).not.toBeNull()
    expect(within(cabecera).queryByRole('link', { name: 'Mensajes' })).toBeNull()
    expect(cabecera.querySelector('button#usuario')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Amigos' })).not.toBeInTheDocument()
    const barra = screen.getByRole('navigation', { name: 'Barra inferior' })
    expect(within(barra).getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')
    expect(within(barra).getByRole('button', { name: 'Buscar' })).toBeInTheDocument()
    expect(within(barra).getByRole('link', { name: 'Mensajes' })).toHaveAttribute('href', '/mensajes')
    expect(within(barra).getByRole('link', { name: 'Carrito' })).toHaveAttribute('href', '/carrito')
    expect(within(barra).getByRole('link', { name: 'Tu perfil' })).toHaveAttribute('href', '/perfil')
  })

  it('móvil anónimo: buscar, wordmark e "Ingresar"; sin chat ni campana', () => {
    usuarioActual = null
    renderHeader({ ancho: 360 })
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ingresar' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Mensajes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Notificaciones' })).not.toBeInTheDocument()
  })

  it('móvil en /buscar: el header no tiene lupa y el wordmark sigue en su columna central', () => {
    const { container } = renderHeader({ ancho: 375, ruta: '/buscar?q=x' })
    expect(within(container.querySelector('header')).queryByRole('button', { name: 'Buscar' })).not.toBeInTheDocument()
    const hijos = [...container.querySelector('header').children]
    expect(hijos).toHaveLength(3)
    expect(hijos[1]).toHaveClass('ui-header__marca')
  })
})

describe('Header móvil: se oculta al bajar y barra inferior', () => {
  afterEach(() => { window.scrollY = 0; localStorage.clear(); document.documentElement.style.removeProperty('--barra-inferior') })
  const desplazar = (y) => { window.scrollY = y; fireEvent.scroll(window) }

  it('al bajar el header gana ui-header--oculto y al subir reaparece; arriba del todo siempre visible', async () => {
    const { container } = renderHeader({ ancho: 375 })
    const cabecera = container.querySelector('header')
    expect(cabecera).not.toHaveClass('ui-header--oculto')
    desplazar(200)
    await vi.waitFor(() => expect(cabecera).toHaveClass('ui-header--oculto'))
    desplazar(120)
    await vi.waitFor(() => expect(cabecera).not.toHaveClass('ui-header--oculto'))
    desplazar(300)
    await vi.waitFor(() => expect(cabecera).toHaveClass('ui-header--oculto'))
    desplazar(0)
    await vi.waitFor(() => expect(cabecera).not.toHaveClass('ui-header--oculto'))
  })

  it('con el buscador desplegado no se oculta', async () => {
    const { container } = renderHeader({ ancho: 375 })
    const cabecera = container.querySelector('header')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    desplazar(300)
    await new Promise((r) => setTimeout(r, 50))
    expect(cabecera).not.toHaveClass('ui-header--oculto')
  })

  it('en escritorio nunca se oculta', async () => {
    const { container } = renderHeader({ ancho: 1280 })
    desplazar(300)
    await new Promise((r) => setTimeout(r, 50))
    expect(container.querySelector('header')).not.toHaveClass('ui-header--oculto')
  })

  it('la barra inferior solo existe en móvil con sesión', () => {
    const { unmount } = renderHeader({ ancho: 1280 })
    expect(screen.queryByRole('navigation', { name: 'Barra inferior' })).toBeNull()
    unmount()
    usuarioActual = null
    renderHeader({ ancho: 375 })
    expect(screen.queryByRole('navigation', { name: 'Barra inferior' })).toBeNull()
  })

  it('publica --barra-inferior mientras está montada (el FAB, los avisos y la página la usan) y la limpia al irse', () => {
    const { unmount } = renderHeader({ ancho: 375 })
    expect(document.documentElement.style.getPropertyValue('--barra-inferior')).toMatch(/52px/)
    unmount()
    expect(document.documentElement.style.getPropertyValue('--barra-inferior')).toBe('')
  })

  it('carrito de la barra: siempre presente; con ítems suma contador y aria-label con la cantidad', () => {
    localStorage.setItem('carrito:v1', JSON.stringify([{ publicacionId: 1, tipoEntrada: 'A', cantidad: 2 }]))
    renderHeader({ ancho: 375 })
    const barra = screen.getByRole('navigation', { name: 'Barra inferior' })
    const carrito = within(barra).getByRole('link', { name: 'Carrito, 2 entradas' })
    expect(carrito.querySelector('.ui-contador')).toHaveTextContent('2')
  })

  it('marca la ruta activa con aria-current="page"', () => {
    renderHeader({ ancho: 375, ruta: '/mensajes' })
    const barra = screen.getByRole('navigation', { name: 'Barra inferior' })
    expect(within(barra).getByRole('link', { name: 'Mensajes' })).toHaveAttribute('aria-current', 'page')
    expect(within(barra).getByRole('link', { name: 'Carrito' })).not.toHaveAttribute('aria-current')
  })

  it('el avatar de la barra lleva al perfil (no abre menú) y queda marcado como activo', async () => {
    renderHeader({ ancho: 375 })
    const barra = screen.getByRole('navigation', { name: 'Barra inferior' })
    await userEvent.click(within(barra).getByRole('link', { name: 'Tu perfil' }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/perfil')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(within(barra).getByRole('link', { name: 'Tu perfil' })).toHaveAttribute('aria-current', 'page')
  })

  it('en /perfil el menú de la hamburguesa mantiene el header visible aunque se haya desplazado', async () => {
    const { container } = renderHeader({ ancho: 375, ruta: '/perfil' })
    desplazar(300)
    await userEvent.click(screen.getByRole('button', { name: 'Menú de tu cuenta' }))
    expect(screen.getByRole('dialog', { name: /menú/i })).toBeInTheDocument()
    expect(container.querySelector('header')).not.toHaveClass('ui-header--oculto')
  })
})
