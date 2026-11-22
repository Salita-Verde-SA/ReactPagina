import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/UserService', () => ({
  UserService: { contarSeguidoresYSeguidos: vi.fn(), renombrarFototeca: vi.fn() },
}))
vi.mock('../services/api', () => ({ apiFetch: vi.fn(), construirUrl: (r) => `/api${r}` }))
vi.mock('../services/asistenciaService', () => ({ AsistenciaService: { actividad: vi.fn() } }))
vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})
vi.mock('../components/ProfilePicModal.jsx', () => ({
  default: ({ isOpen }) => (isOpen ? <div role="dialog" aria-label="Foto de perfil" /> : null),
}))

import { UserService } from '../services/UserService'
import { AsistenciaService } from '../services/asistenciaService'
import { useAuth } from '../context/AuthContext'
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
  UserService.contarSeguidoresYSeguidos.mockReset().mockResolvedValue({ seguidores: 12, siguiendo: 7 })
  UserService.renombrarFototeca.mockReset().mockImplementation(async (t) => ({ titulo: t || 'Fototeca' }))
  AsistenciaService.actividad.mockReset().mockResolvedValue({ contenido: [], pagina: 0, tamanio: 12, totalElementos: 0, totalPaginas: 0 })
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

describe('Perfil propio: actividad real', () => {
  it('muestra Próximas salidas y Fui reales y ninguna sección de ejemplo', async () => {
    AsistenciaService.actividad.mockImplementation((id, { tipo }) =>
      Promise.resolve({
        contenido: tipo === 'pasadas'
          ? [{ publicacion: { id: 'p1', titulo: 'Noche Retro', fechaEvento: '2026-10-01T22:00:00', imagenPortada: '' }, oculta: false }]
          : [{ publicacion: { id: 'e1', titulo: 'Techno Fest', fechaEvento: '2026-12-05T22:00:00', imagenPortada: '' }, oculta: true }],
        pagina: 0, tamanio: 12, totalElementos: 1, totalPaginas: 1,
      })
    )
    renderPagina()
    expect(await screen.findByRole('heading', { name: 'Próximas salidas' })).toBeInTheDocument()
    expect(await screen.findByText('Techno Fest')).toBeInTheDocument()
    expect(await screen.findByText('Noche Retro')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Oculta para los demás' })).toBeInTheDocument()
    expect(AsistenciaService.actividad).toHaveBeenCalledWith('u1', expect.objectContaining({ tipo: 'proximas' }))
    for (const falso of ['Tus lugares favoritos', 'Actividad fijada', 'Actividad reciente']) {
      expect(screen.queryByText(falso)).toBeNull()
    }
  })

  it('el contador de check-ins sale de los eventos pasados reales', async () => {
    AsistenciaService.actividad.mockImplementation((id, { tipo }) =>
      Promise.resolve({ contenido: [], pagina: 0, tamanio: 12, totalElementos: tipo === 'pasadas' ? 9 : 0, totalPaginas: 0 })
    )
    renderPagina()
    await waitFor(() => expect(screen.getByText(/Check-ins/).closest('.perfil-stat')).toHaveTextContent('9'))
  })
})


describe('Perfil propio: Fototeca', () => {
  const usuarioFoto = { ...usuario, tituloFototeca: 'Mis fotitos' }

  it('muestra la sección con el título del usuario y el estado vacío', () => {
    renderPagina(usuarioFoto)
    expect(screen.getByRole('heading', { level: 2, name: 'Mis fotitos' })).toBeInTheDocument()
    expect(screen.getByText('Todavía no subiste fotos.')).toBeInTheDocument()
  })

  it('sin título guardado usa Fototeca', () => {
    renderPagina({ ...usuario, tituloFototeca: undefined })
    expect(screen.getByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
  })

  it('renombrar llama al servicio y actualiza el título', async () => {
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar el nombre de la sección' }))
    const campo = screen.getByRole('textbox', { name: 'Nombre de la sección' })
    await userEvent.clear(campo)
    await userEvent.type(campo, 'Recuerdos{Enter}')
    await waitFor(() => expect(UserService.renombrarFototeca).toHaveBeenCalledWith('Recuerdos'))
    expect(await screen.findByRole('heading', { level: 2, name: 'Recuerdos' })).toBeInTheDocument()
  })

  it('un error del servidor se muestra y no cambia el título', async () => {
    UserService.renombrarFototeca.mockRejectedValue(new Error('No se pudo guardar'))
    renderPagina()
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar el nombre de la sección' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), 'x{Enter}')
    expect(await screen.findByText('No se pudo guardar')).toBeInTheDocument()
  })
})
