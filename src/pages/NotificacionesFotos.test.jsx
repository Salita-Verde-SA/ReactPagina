import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../services/notificacionesService', () => ({
  notificacionesService: { listar: vi.fn(), marcarLeidas: vi.fn(), noLeidas: vi.fn() },
}))
vi.mock('../services/UserService', () => ({
  UserService: { solicitudesRecibidas: vi.fn(), relacion: vi.fn(), seguir: vi.fn(), dejarDeSeguir: vi.fn() },
}))
vi.mock('../hooks/useNoLeidas', () => ({ avisarNoLeidas: vi.fn() }))

import { notificacionesService } from '../services/notificacionesService'
import { UserService } from '../services/UserService'
import { ConfirmarProvider } from '../components/feedback/Confirmar'
import { ToastProvider } from '../components/feedback/Toast'
import Notificaciones from './Notificaciones'

const actor = { id: 'a1', username: 'ana', nombre: 'Ana', apellido: '', fotoPerfil: '', privada: false, verificado: false }
const foto = { id: 'f9', url: '/api/usuarios/u1/fototeca/fotos/f9?v=2' }
const notif = (tipo, otros, extra = {}) => ({
  id: `n-${tipo}-${otros}`,
  tipo,
  leida: true,
  creada: new Date().toISOString(),
  solicitudId: null,
  actor,
  foto,
  otros,
  ...extra,
})
const pagina = (contenido) => ({ contenido, pagina: 0, tamanio: 12, totalElementos: contenido.length, totalPaginas: 1 })

function dibujar() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <Notificaciones />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(notificacionesService).forEach((fn) => fn.mockReset())
  Object.values(UserService).forEach((fn) => fn.mockReset())
  notificacionesService.marcarLeidas.mockResolvedValue({ cantidad: 0 })
  UserService.solicitudesRecibidas.mockResolvedValue(pagina([]))
})

describe('Notificaciones de fotos', () => {
  it('me gusta agrupados: texto con "otros", miniatura y enlace que abre el visor en esa foto', async () => {
    notificacionesService.listar.mockResolvedValue(pagina([notif('ME_GUSTA_FOTO', 3)]))
    dibujar()
    expect(await screen.findByText('A Ana y 3 personas más les gustó tu foto')).toBeInTheDocument()
    const enlace = screen.getByRole('link', { name: /A Ana y 3 personas más les gustó tu foto/ })
    expect(enlace).toHaveAttribute('href', '/perfil?foto=f9')
    const miniatura = enlace.querySelector('img')
    expect(miniatura).not.toBeNull()
    expect(miniatura).toHaveAttribute('src', '/api/usuarios/u1/fototeca/fotos/f9?v=2')
    expect(miniatura).toHaveAttribute('alt', '')
  })

  it('tocar la foto de quien dio me gusta o comentó lleva a su perfil (el resto de la fila abre la foto)', async () => {
    notificacionesService.listar.mockResolvedValue(pagina([notif('ME_GUSTA_FOTO', 0), notif('COMENTARIO_FOTO', 0)]))
    dibujar()
    await screen.findByText('A Ana le gustó tu foto')
    const aPerfil = screen.getAllByRole('link', { name: 'Ver el perfil de Ana' })
    expect(aPerfil).toHaveLength(2)
    aPerfil.forEach((a) => expect(a).toHaveAttribute('href', '/perfil/ana'))
    expect(screen.getByRole('link', { name: /A Ana le gustó tu foto/ })).toHaveAttribute('href', '/perfil?foto=f9')
  })

  it('una notificación de comentario lleva al comentario (foto + comentario); sin id solo abre los comentarios; un me gusta, solo la foto', async () => {
    notificacionesService.listar.mockResolvedValue(
      pagina([
        notif('COMENTARIO_FOTO', 0, { id: 'n1', comentarioId: 'c77' }),
        notif('COMENTARIO_FOTO', 1, { id: 'n2' }),
        notif('ME_GUSTA_FOTO', 0, { id: 'n3', comentarioId: 'c1' }),
      ])
    )
    dibujar()
    await screen.findByText('Ana comentó tu foto')
    const enlaces = document.querySelectorAll('a.notificacion__id')
    expect([...enlaces].map((a) => a.getAttribute('href'))).toEqual([
      '/perfil?foto=f9&comentario=c77',
      '/perfil?foto=f9&comentarios=1',
      '/perfil?foto=f9',
    ])
  })

  it('un solo actor: "A Ana le gustó tu foto"', async () => {
    notificacionesService.listar.mockResolvedValue(pagina([notif('ME_GUSTA_FOTO', 0)]))
    dibujar()
    expect(await screen.findByText('A Ana le gustó tu foto')).toBeInTheDocument()
  })

  it('comentarios con uno y con varios actores', async () => {
    notificacionesService.listar.mockResolvedValue(
      pagina([notif('COMENTARIO_FOTO', 0), notif('COMENTARIO_FOTO', 2, { id: 'otra' })])
    )
    dibujar()
    expect(await screen.findByText('Ana comentó tu foto')).toBeInTheDocument()
    expect(screen.getByText('Ana y 2 personas más comentaron tu foto')).toBeInTheDocument()
  })

  it('no ofrece botón de seguimiento en las de fotos', async () => {
    notificacionesService.listar.mockResolvedValue(pagina([notif('ME_GUSTA_FOTO', 0)]))
    dibujar()
    await screen.findByText('A Ana le gustó tu foto')
    expect(UserService.relacion).not.toHaveBeenCalled()
  })

  it('las de seguimiento conservan su texto y su enlace al perfil del actor', async () => {
    UserService.relacion.mockResolvedValue({ siguiendo: false, solicitado: false, teSigue: true, mutuo: false, privada: false, solicitudRecibidaId: null })
    notificacionesService.listar.mockResolvedValue(pagina([{ ...notif('NUEVO_SEGUIDOR', 0), foto: undefined, otros: undefined }]))
    dibujar()
    expect(await screen.findByText('empezó a seguirte.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ana/ })).toHaveAttribute('href', '/perfil/ana')
  })
})
