import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../services/UserService', () => ({
  UserService: {
    perfilPorUsername: vi.fn(),
    relacion: vi.fn(),
    seguir: vi.fn(),
    dejarDeSeguir: vi.fn(),
    aceptar: vi.fn(),
    rechazar: vi.fn(),
    bloquear: vi.fn(),
    seguidoresEnComun: vi.fn(),
  },
}))
vi.mock('../services/api', () => ({ apiFetch: vi.fn(), construirUrl: (r) => `/api${r}` }))
vi.mock('../services/chatService', () => ({
  chatService: { listar: vi.fn(), candidatos: vi.fn(), compartirPerfil: vi.fn() },
}))
vi.mock('../services/asistenciaService', () => ({ AsistenciaService: { actividad: vi.fn() } }))
vi.mock('../services/perfilSeccionesService', () => ({
  PerfilSeccionesService: { secciones: vi.fn(), salidasMeGustan: vi.fn(), lugaresSeguidos: vi.fn() },
}))
vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { UserService } from '../services/UserService'
import { chatService } from '../services/chatService'
import { AsistenciaService } from '../services/asistenciaService'
import { PerfilSeccionesService } from '../services/perfilSeccionesService'
import { useAuth } from '../context/AuthContext'
import { ModalContext } from '../context/ModalContext'
import { ConfirmarProvider } from '../components/feedback/Confirmar'
import { ToastProvider } from '../components/feedback/Toast'
import UserProfile from './UserProfile'

const yo = { id: 'u1', username: 'yo', roles: ['USER'] }
const relacionBase = { siguiendo: false, solicitado: false, teSigue: false, mutuo: false, privada: false, solicitudRecibidaId: null }
const ana = {
  id: 'u2', username: 'ana', nombre: 'Ana', apellido: 'Pérez', fotoPerfil: '', roles: ['USER'],
  privada: false, nivel: 'COMPLETO', cantidadSeguidores: 5, cantidadSeguidos: 3, cantidadEventosAsistidos: 2,
  localidad: 'CAPITAL', actividadVisible: true, relacion: relacionBase,
}
const anaPrivada = {
  ...ana, privada: true, nivel: 'RESTRINGIDO', localidad: undefined, actividadVisible: false,
  relacion: { ...relacionBase, privada: true },
}

function renderPagina(ruta = '/perfil/ana') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <ToastProvider>
        <ConfirmarProvider>
          <ModalContext.Provider value={{ showModal: vi.fn(), hideModal: vi.fn() }}>
            <Routes>
              <Route path="/perfil/:username" element={<UserProfile />} />
              <Route path="/perfil" element={<p>mi perfil</p>} />
              <Route path="/404" element={<p>no encontrado</p>} />
              <Route path="/conexiones" element={<p>pantalla conexiones</p>} />
            </Routes>
          </ModalContext.Provider>
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  useAuth.mockReturnValue({ usuario: yo })
  Object.values(UserService).forEach((fn) => fn.mockReset())
  UserService.perfilPorUsername.mockResolvedValue(ana)
  UserService.seguidoresEnComun.mockResolvedValue({ total: 0, muestra: [] })
  AsistenciaService.actividad.mockReset().mockResolvedValue({ contenido: [], pagina: 0, tamanio: 12, totalElementos: 0, totalPaginas: 0 })
  Object.values(PerfilSeccionesService).forEach((fn) => fn.mockReset())
  PerfilSeccionesService.secciones.mockResolvedValue({ secciones: [] })
})

describe('Seguido por (seguidores en común)', () => {
  const comunes = { total: 4, muestra: [{ id: 'c1', username: 'carla', fotoPerfil: '' }, { id: 'c2', username: 'beto', fotoPerfil: '' }] }

  it('muestra la línea bajo la bio con el total y enlaza a los seguidores', async () => {
    UserService.seguidoresEnComun.mockResolvedValue(comunes)
    renderPagina()
    const enlace = await screen.findByRole('link', { name: /4 personas que seguís siguen esta cuenta/ })
    expect(enlace).toHaveAttribute('href', '/perfil/ana/seguidores')
    expect(UserService.seguidoresEnComun).toHaveBeenCalledWith('u2')
  })

  it('con 0 en común no muestra nada', async () => {
    renderPagina()
    await screen.findByRole('heading', { level: 1, name: 'Ana Pérez' })
    await waitFor(() => expect(UserService.seguidoresEnComun).toHaveBeenCalled())
    expect(screen.queryByText(/que seguís sigue/)).not.toBeInTheDocument()
  })

  it('en una cuenta privada sin seguir muestra el texto pero sin enlace', async () => {
    UserService.perfilPorUsername.mockResolvedValue(anaPrivada)
    UserService.seguidoresEnComun.mockResolvedValue({ total: 1, muestra: [comunes.muestra[0]] })
    renderPagina()
    expect(await screen.findByText('1 persona que seguís sigue esta cuenta')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /que seguís sigue/ })).not.toBeInTheDocument()
  })

  it('sin sesión no consulta ni muestra la línea', async () => {
    useAuth.mockReturnValue({ usuario: null })
    renderPagina()
    await screen.findByRole('heading', { level: 1, name: 'Ana Pérez' })
    expect(UserService.seguidoresEnComun).not.toHaveBeenCalled()
  })

  it('si la consulta falla se oculta en silencio', async () => {
    UserService.seguidoresEnComun.mockRejectedValue(new Error('x'))
    renderPagina()
    await screen.findByRole('heading', { level: 1, name: 'Ana Pérez' })
    await waitFor(() => expect(UserService.seguidoresEnComun).toHaveBeenCalled())
    expect(screen.queryByText(/que seguís sigue/)).not.toBeInTheDocument()
  })
})

describe('Perfil ajeno', () => {
  it('muestra h1 con el nombre, @usuario y avatar con iniciales si no hay foto', async () => {
    renderPagina()
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('@ana')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Ana Pérez' })).toHaveTextContent('AP')
    expect(UserService.perfilPorUsername).toHaveBeenCalledWith('ana')
  })

  it('con acceso completo los contadores enlazan a las pestañas del perfil', async () => {
    renderPagina()
    expect(await screen.findByRole('link', { name: /5\s*Seguidores/ })).toHaveAttribute('href', '/perfil/ana/seguidores')
    expect(screen.getByRole('link', { name: /3\s*Siguiendo/ })).toHaveAttribute('href', '/perfil/ana/seguidos')
    expect(screen.queryByText('Esta cuenta es privada')).not.toBeInTheDocument()
  })

  it('pulsar "Seguir" en una cuenta pública pasa a "Siguiendo" y suma un seguidor al instante', async () => {
    UserService.seguir.mockResolvedValue({ estado: 'SIGUIENDO' })
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Seguir a Ana Pérez' }))
    expect(await screen.findByRole('button', { name: 'Siguiendo a Ana Pérez' })).toHaveAttribute('aria-pressed', 'true')
    expect(UserService.seguir).toHaveBeenCalledWith('u2')
    expect(screen.getByRole('link', { name: /6\s*Seguidores/ })).toBeInTheDocument()
  })

  it('si ya la sigue arranca en "Siguiendo"', async () => {
    UserService.perfilPorUsername.mockResolvedValue({ ...ana, relacion: { ...relacionBase, siguiendo: true } })
    renderPagina()
    expect(await screen.findByRole('button', { name: 'Siguiendo a Ana Pérez' })).toBeInTheDocument()
  })

  it('el propio perfil redirige a /perfil', async () => {
    UserService.perfilPorUsername.mockResolvedValue({ ...ana, id: 'u1', username: 'yo' })
    renderPagina('/perfil/yo')
    expect(await screen.findByText('mi perfil')).toBeInTheDocument()
  })

  it('un usuario inexistente (404) redirige a /404', async () => {
    UserService.perfilPorUsername.mockRejectedValue(Object.assign(new Error('Usuario no encontrado'), { status: 404 }))
    renderPagina('/perfil/nadie')
    expect(await screen.findByText('no encontrado')).toBeInTheDocument()
  })

  it('un error que no es 404 muestra un aviso con reintento y no redirige', async () => {
    UserService.perfilPorUsername.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    renderPagina()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    UserService.perfilPorUsername.mockResolvedValue(ana)
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeInTheDocument()
  })

  it('mientras carga muestra un estado de carga anunciado', () => {
    UserService.perfilPorUsername.mockReturnValue(new Promise(() => {}))
    renderPagina()
    expect(screen.getByRole('status', { name: /Cargando perfil/ })).toBeInTheDocument()
  })

  it('sin actividad visible avisa que no la comparte, sin pedir secciones ni mostrar el contador', async () => {
    UserService.perfilPorUsername.mockResolvedValue({ ...ana, actividadVisible: false, cantidadEventosAsistidos: null })
    renderPagina()
    expect(await screen.findByText(/no comparte su actividad/i)).toBeInTheDocument()
    expect(PerfilSeccionesService.secciones).not.toHaveBeenCalled()
    expect(screen.queryByText(/Check-ins/)).toBeNull()
  })

  it('con actividad visible hace una sola llamada a /secciones y muestra lo que el servidor devuelve', async () => {
    PerfilSeccionesService.secciones.mockResolvedValue({
      secciones: [
        { tipo: 'MIS_GENEROS', generos: ['techno'], tiposLugar: [], hayMas: false },
        { tipo: 'PROXIMAS', eventos: [{ publicacion: { id: 'e1', titulo: 'Techno Fest', fechaEvento: '2026-12-05T22:00:00', imagenPortada: '' }, oculta: false }], hayMas: false },
      ],
    })
    renderPagina()
    expect(await screen.findByText('Techno Fest')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Mis géneros', 'Próximas salidas'])
    expect(PerfilSeccionesService.secciones).toHaveBeenCalledTimes(1)
    expect(PerfilSeccionesService.secciones).toHaveBeenCalledWith('u2')
    expect(AsistenciaService.actividad).not.toHaveBeenCalled()
    expect(screen.queryByText(/Lugares favoritos/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Organizar perfil' })).toBeNull()
    expect(screen.getByText(/Check-ins/).closest('.perfil-stat')).toHaveTextContent('2')
  })

  it('un 403 de las secciones dice que no comparte su actividad', async () => {
    PerfilSeccionesService.secciones.mockRejectedValue(Object.assign(new Error('x'), { status: 403 }))
    renderPagina()
    expect(await screen.findByText('Ana no comparte su actividad.')).toBeInTheDocument()
  })
})

describe('Perfil restringido (cuenta privada sin seguir)', () => {
  it('muestra el estado privado, no pide listas y los contadores no son enlaces', async () => {
    UserService.perfilPorUsername.mockResolvedValue(anaPrivada)
    renderPagina()

    expect(await screen.findByText('Esta cuenta es privada')).toBeInTheDocument()
    expect(screen.getByText(/Seguila para ver a dónde va, sus seguidores y a quién sigue/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Seguidores/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Siguiendo/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Seguidores/)).toBeInTheDocument()
    expect(screen.queryByText(/Actividad/)).not.toBeInTheDocument()
    expect(PerfilSeccionesService.secciones).not.toHaveBeenCalled()
  })

  it('seguir una cuenta privada pasa a "Solicitado" sin sumar seguidores', async () => {
    UserService.perfilPorUsername.mockResolvedValue(anaPrivada)
    UserService.seguir.mockResolvedValue({ estado: 'SOLICITADO' })
    renderPagina()

    await userEvent.click(await screen.findByRole('button', { name: 'Seguir a Ana Pérez' }))

    expect(await screen.findByRole('button', { name: 'Solicitado a Ana Pérez' })).toBeInTheDocument()
    expect(screen.getByText(/5/)).toBeInTheDocument()
  })

  it('si el perfil me mandó una solicitud, se puede aceptar desde su perfil', async () => {
    UserService.perfilPorUsername.mockResolvedValue({
      ...anaPrivada, relacion: { ...anaPrivada.relacion, solicitudRecibidaId: 's5' },
    })
    UserService.aceptar.mockResolvedValue({})
    renderPagina()

    await userEvent.click(await screen.findByRole('button', { name: 'Aceptar solicitud de Ana Pérez' }))
    await waitFor(() => expect(UserService.aceptar).toHaveBeenCalledWith('s5'))
  })
})

describe('Bloquear desde el perfil', () => {
  const abrirMenu = async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Más opciones' }))
  }

  it('el menú ofrece "Bloquear" y pide confirmación explicando los efectos', async () => {
    renderPagina()
    await abrirMenu()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bloquear a Ana Pérez' }))

    const dialogo = await screen.findByRole('dialog')
    expect(dialogo).toHaveTextContent('dejan de seguirse')
    expect(dialogo).toHaveTextContent('no van a poder verse')
    expect(UserService.bloquear).not.toHaveBeenCalled()
  })

  it('al confirmar bloquea y sale del perfil', async () => {
    UserService.bloquear.mockResolvedValue(null)
    renderPagina()
    await abrirMenu()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bloquear a Ana Pérez' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Bloquear' }))

    await waitFor(() => expect(UserService.bloquear).toHaveBeenCalledWith('u2'))
    expect(await screen.findByText('pantalla conexiones')).toBeInTheDocument()
  })

  it('cancelar no bloquea', async () => {
    renderPagina()
    await abrirMenu()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bloquear a Ana Pérez' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    expect(UserService.bloquear).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeInTheDocument()
  })

  it('si falla el bloqueo se queda en el perfil y avisa', async () => {
    UserService.bloquear.mockRejectedValue(Object.assign(new Error('No se pudo bloquear'), { status: 500 }))
    renderPagina()
    await abrirMenu()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bloquear a Ana Pérez' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Bloquear' }))
    expect(await screen.findByText(/servidor|No se pudo bloquear/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeInTheDocument()
  })
})

describe('Compartir en el perfil ajeno', () => {
  const anchoOriginal = window.innerWidth
  const fijarAncho = (ancho) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: ancho })
  afterEach(() => fijarAncho(anchoOriginal))

  it('en celular "Compartir" sale del encabezado y vive en el menú de los 3 puntos', async () => {
    fijarAncho(390)
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Más opciones' }))
    expect(screen.queryByRole('button', { name: /^compartir$/i })).toBeNull()
    expect(screen.getByRole('menuitem', { name: 'Compartir perfil' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Bloquear a Ana Pérez' })).toBeInTheDocument()
  })

  it('en escritorio también: "Compartir" vive en el menú de los 3 puntos', async () => {
    fijarAncho(1280)
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Más opciones' }))
    expect(screen.queryByRole('button', { name: /^compartir$/i })).toBeNull()
    expect(screen.getByRole('menuitem', { name: 'Compartir perfil' })).toBeInTheDocument()
  })
})


describe('Compartir perfil abre la hoja', () => {
  beforeEach(() => {
    chatService.listar.mockReset().mockResolvedValue({ contenido: [] })
    chatService.candidatos.mockReset().mockResolvedValue({ contenido: [] })
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue() } })
  })

  it('el ítem "Compartir perfil" abre la hoja con la fila de Ana y su enlace, sin navigator.share', async () => {
    const compartirNativo = vi.fn()
    Object.defineProperty(navigator, 'share', { configurable: true, writable: true, value: compartirNativo })
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Más opciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Compartir perfil' }))
    const hoja = await screen.findByRole('dialog', { name: 'Compartir este perfil' })
    expect(within(hoja).getByText('@ana')).toBeInTheDocument()
    expect(within(hoja).getByRole('button', { name: /Otras apps/ })).toBeInTheDocument()
    expect(compartirNativo).not.toHaveBeenCalled()
    Reflect.deleteProperty(navigator, 'share')
  })

  it('sin compartir nativo la hoja muestra el enlace del perfil', async () => {
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Más opciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Compartir perfil' }))
    const hoja = await screen.findByRole('dialog', { name: 'Compartir este perfil' })
    expect(within(hoja).getByRole('textbox', { name: 'Enlace del perfil' })).toHaveValue(`${window.location.origin}/perfil/ana`)
  })

  it('al cerrar la hoja el foco vuelve a "Más opciones"', async () => {
    renderPagina()
    const mas = await screen.findByRole('button', { name: 'Más opciones' })
    await userEvent.click(mas)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Compartir perfil' }))
    await screen.findByRole('dialog', { name: 'Compartir este perfil' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(mas).toHaveFocus())
  })
})

describe('Fototeca en perfiles ajenos', () => {
  it('no se muestra por ahora (aunque el servidor mande el título) ni en cuentas restringidas', async () => {
    UserService.perfilPorUsername.mockResolvedValue({ ...ana, tituloFototeca: 'Mis fotitos' })
    const { unmount } = renderPagina()
    await screen.findByRole('heading', { level: 1, name: 'Ana Pérez' })
    expect(screen.queryByRole('heading', { name: 'Mis fotitos' })).not.toBeInTheDocument()
    expect(screen.queryByText('Todavía no subiste fotos.')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cambiar el nombre de la sección' })).not.toBeInTheDocument()
    unmount()

    UserService.perfilPorUsername.mockResolvedValue({ ...anaPrivada, tituloFototeca: null })
    renderPagina()
    await screen.findByRole('heading', { level: 1, name: 'Ana Pérez' })
    expect(screen.queryByRole('heading', { name: /fototeca/i })).not.toBeInTheDocument()
  })
})
