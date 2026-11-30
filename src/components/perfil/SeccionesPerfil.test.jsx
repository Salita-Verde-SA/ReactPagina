import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/asistenciaService', () => ({ AsistenciaService: { actividad: vi.fn() } }))
vi.mock('../../services/fototecaService', () => ({
  FototecaService: { mia: vi.fn(), deUsuario: vi.fn(), urlFoto: (f) => f.url },
}))
vi.mock('../../services/perfilSeccionesService', () => ({
  PerfilSeccionesService: { salidasMeGustan: vi.fn(), lugaresSeguidos: vi.fn() },
}))

import { AsistenciaService } from '../../services/asistenciaService'
import { FototecaService } from '../../services/fototecaService'
import { PerfilSeccionesService } from '../../services/perfilSeccionesService'
import SeccionesPerfil from './SeccionesPerfil'

const evento = (id, titulo) => ({
  publicacion: { id, titulo, fechaEvento: '2026-12-05T22:00:00', imagenPortada: '/img/Generos/TECHNO.jpg', lugarNombre: 'Club' },
  oculta: false,
})

function renderPerfil(props) {
  return render(
    <MemoryRouter>
      <SeccionesPerfil usuarioId="u1" nombre="Ana Pérez" secciones={[]} cargando={false} {...props} />
    </MemoryRouter>
  )
}

beforeEach(() => {
  AsistenciaService.actividad.mockReset()
  Object.values(PerfilSeccionesService).forEach((fn) => fn.mockReset())
  FototecaService.mia.mockReset().mockResolvedValue({ titulo: 'Fototeca', cantidad: 0, maximo: 30, fotos: [] })
  FototecaService.deUsuario.mockReset()
})

describe('SeccionesPerfil', () => {
  it('renderiza las secciones en el orden recibido, sin pedir nada más al montar', () => {
    renderPerfil({
      secciones: [
        { tipo: 'MIS_GENEROS', generos: ['techno'], tiposLugar: [], hayMas: false },
        { tipo: 'FUI', eventos: [evento('e1', 'Noche Retro')], hayMas: false },
        { tipo: 'PROXIMAS', eventos: [evento('e2', 'Techno Fest')], hayMas: false },
      ],
    })
    const titulos = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(titulos).toEqual(['Mis géneros', 'Fui', 'Próximas salidas'])
    expect(AsistenciaService.actividad).not.toHaveBeenCalled()
    expect(PerfilSeccionesService.salidasMeGustan).not.toHaveBeenCalled()
  })

  it('mientras carga muestra un esqueleto accesible y ningún título', () => {
    renderPerfil({ cargando: true })
    expect(screen.getByRole('status', { name: 'Cargando perfil…' })).toBeInTheDocument()
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0)
  })

  it('en el perfil propio una sección vacía muestra el estado vacío accionable', () => {
    renderPerfil({
      propia: true,
      secciones: [{ tipo: 'LUGARES_SEGUIDOS', lugares: [], hayMas: false }],
    })
    expect(screen.getByRole('heading', { level: 2, name: 'Lugares que sigo' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buscar lugares' })).toHaveAttribute('href', '/buscar?tipo=lugares')
  })

  it('en el perfil ajeno una sección vacía no deja ni el título', () => {
    renderPerfil({ propia: false, secciones: [{ tipo: 'LUGARES_SEGUIDOS', lugares: [], hayMas: false }] })
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
  })

  it('un 403 dice que no comparte su actividad con el primer nombre', () => {
    renderPerfil({ prohibido: true })
    expect(screen.getByText('Ana no comparte su actividad.')).toBeInTheDocument()
  })

  it('un error ofrece reintentar', async () => {
    const onReintentar = vi.fn()
    renderPerfil({ error: Object.assign(new Error('x'), { status: 500 }), onReintentar })
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onReintentar).toHaveBeenCalled()
  })

  it('"Ver más" de Fui pide la actividad pasada de la persona, de a 10', async () => {
    AsistenciaService.actividad.mockResolvedValue({ contenido: [evento('e9', 'Más viejo')], totalPaginas: 2 })
    renderPerfil({ secciones: [{ tipo: 'FUI', eventos: [evento('e1', 'Noche Retro')], hayMas: true }] })
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }))
    expect(AsistenciaService.actividad).toHaveBeenCalledWith('u1', { tipo: 'pasadas', page: 1, size: 10 })
    expect(await screen.findByText('Más viejo')).toBeInTheDocument()
  })

  it('"Ver más" de Salidas que me gustan y de Lugares que sigo usan sus rutas', async () => {
    PerfilSeccionesService.salidasMeGustan.mockResolvedValue({ contenido: [evento('e8', 'Otro like')], totalPaginas: 2 })
    PerfilSeccionesService.lugaresSeguidos.mockResolvedValue({ contenido: [], totalPaginas: 2 })
    renderPerfil({
      secciones: [
        { tipo: 'SALIDAS_ME_GUSTAN', eventos: [evento('e1', 'Like')], hayMas: true },
        { tipo: 'LUGARES_SEGUIDOS', lugares: [{ id: 'L1', nombre: 'Uno', tipo: 'BAR', verificado: false }], hayMas: true },
      ],
    })
    const botones = screen.getAllByRole('button', { name: 'Ver más' })
    await userEvent.click(botones[0])
    expect(PerfilSeccionesService.salidasMeGustan).toHaveBeenCalledWith('u1', { page: 1, size: 10 })
    await userEvent.click(screen.getAllByRole('button', { name: 'Ver más' })[0])
    expect(PerfilSeccionesService.lugaresSeguidos).toHaveBeenCalledWith('u1', { page: 1, size: 10 })
  })

  it('la Fototeca propia usa el título recibido y permite renombrarla', async () => {
    const onGuardarFototeca = vi.fn().mockResolvedValue()
    renderPerfil({
      propia: true,
      tituloFototeca: 'Mis fotitos',
      onGuardarFototeca,
      secciones: [{ tipo: 'FOTOTECA', titulo: 'Fototeca', hayMas: false }],
    })
    expect(screen.getByRole('heading', { level: 2, name: 'Mis fotitos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cambiar el nombre de la sección' })).toBeInTheDocument()
  })

  it('la Fototeca de otra persona muestra los álbumes que trae la sección, sin título editable', () => {
    const f1 = { id: 'f1', url: '/api/usuarios/u1/fototeca/fotos/f1', ancho: 4, alto: 5, leyenda: 'La previa' }
    const f2 = { id: 'f2', url: '/api/usuarios/u1/fototeca/fotos/f2', ancho: 4, alto: 5, leyenda: null }
    const albumes = [{ id: 'a1', titulo: 'Verano', salida: null, fecha: '2026-11-20', cantidad: 2, portada: f1, primeras: [f1, f2] }]
    renderPerfil({ secciones: [{ tipo: 'FOTOTECA', titulo: 'Fotos de Ana', albumes, hayMas: false }] })
    expect(screen.getByRole('heading', { level: 2, name: 'Fotos de Ana' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir álbum Verano, 2 fotos' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'La previa' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cambiar el nombre de la sección' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Agregar fotos' })).toBeNull()
    expect(FototecaService.deUsuario).not.toHaveBeenCalled()
  })

  it('una Fototeca ajena vacía no dibuja nada', () => {
    renderPerfil({ secciones: [{ tipo: 'FOTOTECA', titulo: 'Fototeca', albumes: [], hayMas: false }] })
    expect(screen.queryByRole('heading', { name: 'Fototeca' })).toBeNull()
  })
})
