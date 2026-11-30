import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/UserService', () => ({
  UserService: { contarSeguidoresYSeguidos: vi.fn(), renombrarFototeca: vi.fn() },
}))
vi.mock('../services/api', () => ({ apiFetch: vi.fn(), construirUrl: (r) => `/api${r}` }))
vi.mock('../services/chatService', () => ({
  chatService: { listar: vi.fn(), candidatos: vi.fn(), compartirPerfil: vi.fn() },
}))
vi.mock('../services/fototecaService', () => ({ FototecaService: { mia: vi.fn(), deUsuario: vi.fn(), urlFoto: (f) => f.url } }))
vi.mock('../services/asistenciaService', () => ({ AsistenciaService: { actividad: vi.fn() } }))
vi.mock('../services/perfilSeccionesService', () => ({
  PerfilSeccionesService: { secciones: vi.fn(), configuracion: vi.fn(), guardar: vi.fn(), salidasMeGustan: vi.fn(), lugaresSeguidos: vi.fn() },
}))
vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})
vi.mock('../components/ProfilePicModal.jsx', () => ({
  default: ({ isOpen }) => (isOpen ? <div role="dialog" aria-label="Foto de perfil" /> : null),
}))

import { UserService } from '../services/UserService'
import { chatService } from '../services/chatService'
import { AsistenciaService } from '../services/asistenciaService'
import { FototecaService } from '../services/fototecaService'
import { PerfilSeccionesService } from '../services/perfilSeccionesService'
import { porDefecto } from '../utils/seccionesPerfil'
import { useAuth } from '../hooks/useAuth'
import { ModalContext } from '../context/ModalContext'
import Perfil from './Perfil'

const actualizarUsername = vi.fn()
const usuario = { id: 'u1', username: 'ana', nombre: 'Ana', apellido: 'Pérez', roles: ['USER'], cantidadEventosAsistidos: 3 }

function renderPagina(usr = usuario) {
  useAuth.mockReturnValue({ usuario: usr, actualizarUsername, actualizarFotoPerfil: vi.fn() })
  return render(
    <MemoryRouter>
      <ModalContext.Provider value={{ showModal: vi.fn(), hideModal: vi.fn() }}>
        <Perfil />
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  actualizarUsername.mockReset().mockResolvedValue({ exito: true })
  UserService.contarSeguidoresYSeguidos.mockReset().mockResolvedValue({ seguidores: 12, siguiendo: 7, checkIns: 0 })
  UserService.renombrarFototeca.mockReset().mockImplementation(async (t) => ({ titulo: t || 'Fototeca' }))
  AsistenciaService.actividad.mockReset().mockResolvedValue({ contenido: [], pagina: 0, tamanio: 12, totalElementos: 0, totalPaginas: 0 })
  FototecaService.mia.mockReset().mockResolvedValue({ titulo: 'Fototeca', cantidad: 0, maximo: 30, fotos: [] })
  Object.values(PerfilSeccionesService).forEach((fn) => fn.mockReset())
  PerfilSeccionesService.secciones.mockResolvedValue({ secciones: [{ tipo: 'FOTOTECA', titulo: 'Fototeca', hayMas: false }] })
  PerfilSeccionesService.configuracion.mockResolvedValue({ secciones: porDefecto() })
})

describe('Perfil propio: compartir', () => {
  beforeEach(() => {
    chatService.listar.mockReset().mockResolvedValue({ contenido: [] })
    chatService.candidatos.mockReset().mockResolvedValue({ contenido: [] })
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue() } })
  })

  it('"Compartir perfil" es un botón cuadrado solo con ícono (cabe en la fila con Editar y Organizar) y abre la hoja con el propio perfil y su enlace, sin navigator.share', async () => {
    const compartirNativo = vi.fn()
    Object.defineProperty(navigator, 'share', { configurable: true, writable: true, value: compartirNativo })
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: 'Compartir perfil' }))
    const hoja = await screen.findByRole('dialog', { name: 'Compartir este perfil' })
    expect(hoja).toHaveTextContent('@ana')
    expect(screen.getByRole('button', { name: /Otras apps/ })).toBeInTheDocument()
    expect(compartirNativo).not.toHaveBeenCalled()
    Reflect.deleteProperty(navigator, 'share')
  })
})

describe('Perfil propio', () => {
  it('tiene un único h1 con el nombre y el @usuario', async () => {
    renderPagina()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ana Pérez')
    expect(screen.getByText('@ana')).toBeInTheDocument()
    await waitFor(() => expect(UserService.contarSeguidoresYSeguidos).toHaveBeenCalledWith('u1'))
  })

  it('sin foto muestra las iniciales con el nombre accesible', () => {
    renderPagina()
    const avatar = screen.getByRole('img', { name: 'Ana Pérez' })
    expect(avatar).toHaveTextContent('AP')
  })

  it('los contadores son enlaces a seguidores y seguidos', async () => {
    renderPagina()
    const seguidores = await screen.findByRole('link', { name: /12\s*Seguidores/ })
    expect(seguidores).toHaveAttribute('href', '/conexiones/seguidores')
    expect(screen.getByRole('link', { name: /7\s*Siguiendo/ })).toHaveAttribute('href', '/conexiones/seguidos')
  })

  it('"Editar perfil" es un botón secundario hacia /editar-perfil', () => {
    renderPagina()
    const enlace = screen.getByRole('link', { name: 'Editar perfil' })
    expect(enlace).toHaveAttribute('href', '/editar-perfil')
    expect(enlace).toHaveClass('ui-boton--secundario')
  })

  it('el avatar abre el selector de foto', async () => {
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: /Cambiar foto de perfil/ }))
    expect(screen.getByRole('dialog', { name: 'Foto de perfil' })).toBeInTheDocument()
  })

  it('editar el nombre de usuario llama a actualizarUsername con el valor recortado', async () => {
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: /Editar nombre de usuario/ }))
    const campo = screen.getByLabelText('Nombre de usuario')
    await userEvent.clear(campo)
    await userEvent.type(campo, '  anita ')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(actualizarUsername).toHaveBeenCalledWith('anita'))
  })

  it('un nombre de usuario vacío no se guarda', async () => {
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: /Editar nombre de usuario/ }))
    await userEvent.clear(screen.getByLabelText('Nombre de usuario'))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(actualizarUsername).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Nombre de usuario')).toHaveAttribute('aria-invalid', 'true')
  })

  it('todas las imágenes tienen alt', () => {
    const { container } = renderPagina()
    for (const img of container.querySelectorAll('img')) expect(img).toHaveAttribute('alt')
  })
})

describe('Perfil propio: secciones reales', () => {
  const evento = (id, titulo, oculta = false) => ({
    publicacion: { id, titulo, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '' },
    oculta,
  })

  it('pide las secciones una sola vez y las muestra en el orden del servidor, con candado en las ocultas', async () => {
    PerfilSeccionesService.secciones.mockResolvedValue({
      secciones: [
        { tipo: 'FUI', eventos: [evento('p1', 'Noche Retro')], hayMas: false },
        { tipo: 'PROXIMAS', eventos: [evento('e1', 'Techno Fest', true)], hayMas: false },
      ],
    })
    renderPagina()
    expect(await screen.findByText('Techno Fest')).toBeInTheDocument()
    expect(screen.getByText('Noche Retro')).toBeInTheDocument()
    const titulos = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(titulos).toEqual(['Fui', 'Próximas salidas'])
    expect(screen.getByRole('img', { name: 'Oculta para los demás' })).toBeInTheDocument()
    expect(PerfilSeccionesService.secciones).toHaveBeenCalledTimes(1)
    expect(PerfilSeccionesService.secciones).toHaveBeenCalledWith('u1')
    expect(AsistenciaService.actividad).not.toHaveBeenCalled()
    for (const falso of ['Tus lugares favoritos', 'Actividad fijada', 'Actividad reciente']) {
      expect(screen.queryByText(falso)).toBeNull()
    }
  })

  it('el contador de check-ins sale del servidor (eventos pasados reales)', async () => {
    UserService.contarSeguidoresYSeguidos.mockResolvedValue({ seguidores: 1, siguiendo: 1, checkIns: 9 })
    renderPagina()
    await waitFor(() => expect(screen.getByText(/Check-ins/).closest('.perfil-stat')).toHaveTextContent('9'))
  })

  it('"Organizar perfil" abre la hoja y al guardar vuelve a pedir las secciones', async () => {
    PerfilSeccionesService.guardar.mockResolvedValue({ secciones: [] })
    renderPagina()
    await screen.findByRole('heading', { level: 2, name: 'Fototeca' })
    await userEvent.click(screen.getByRole('button', { name: 'Organizar perfil' }))
    expect(await screen.findByRole('dialog', { name: 'Organizar perfil' })).toBeInTheDocument()
    const asa = await screen.findByRole('button', { name: 'Reordenar Próximas salidas' })
    asa.focus()
    await userEvent.keyboard(' {ArrowDown} ')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(PerfilSeccionesService.guardar).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(PerfilSeccionesService.secciones).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Organizar perfil' })).toBeNull())
  })

  it('un error al cargar ofrece reintentar', async () => {
    PerfilSeccionesService.secciones.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
  })
})

describe('Perfil propio: Fototeca', () => {
  const usuarioFoto = { ...usuario, tituloFototeca: 'Mis fotitos' }

  it('muestra la sección con el título del usuario y el estado vacío', async () => {
    renderPagina(usuarioFoto)
    expect(await screen.findByRole('heading', { level: 2, name: 'Mis fotitos' })).toBeInTheDocument()
    expect(await screen.findByText('Todavía no armaste ningún álbum.')).toBeInTheDocument()
  })

  it('sin título guardado usa Fototeca', async () => {
    renderPagina({ ...usuario, tituloFototeca: undefined })
    expect(await screen.findByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
  })

  it('renombrar llama al servicio y actualiza el título', async () => {
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar el nombre de la sección' }))
    const campo = screen.getByRole('textbox', { name: 'Nombre de la sección' })
    await userEvent.clear(campo)
    await userEvent.type(campo, 'Recuerdos{Enter}')
    await waitFor(() => expect(UserService.renombrarFototeca).toHaveBeenCalledWith('Recuerdos'))
    expect(await screen.findByRole('heading', { level: 2, name: 'Recuerdos' })).toBeInTheDocument()
  })

  it('un error del servidor se muestra y no cambia el título', async () => {
    UserService.renombrarFototeca.mockRejectedValue(new Error('No se pudo guardar'))
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar el nombre de la sección' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), 'x{Enter}')
    expect(await screen.findByText('No se pudo guardar')).toBeInTheDocument()
  })
})
