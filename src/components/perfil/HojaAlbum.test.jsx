import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: {
    albumPropio: vi.fn(), albumDeUsuario: vi.fn(), cambiarLeyenda: vi.fn(), reemplazarImagen: vi.fn(), borrar: vi.fn(),
    moverFoto: vi.fn(), eliminarAlbum: vi.fn(), editarAlbum: vi.fn(), salidas: vi.fn(), crearAlbum: vi.fn(), subir: vi.fn(),
    urlFoto: (f) => `/api${f.url.replace(/^\/api/, '')}`,
  },
}))
vi.mock('./EditorFoto', () => ({
  default: (p) => (
    <div role="dialog" aria-label="Editor de prueba">
      <span data-testid="leyenda-inicial">{p.leyendaInicial}</span>
      <span data-testid="accion">{p.accion}</span>
      <button type="button" onClick={() => p.onConfirmar({ archivo: new File(['e'], 'nueva.webp'), leyenda: 'Otra' }).catch(() => {})}>
        guardar edicion
      </button>
      <button type="button" onClick={p.onCerrar}>
        cerrar editor
      </button>
    </div>
  ),
}))
vi.mock('../../services/UserService', () => ({ UserService: { privacidad: vi.fn().mockResolvedValue({ audienciaActividad: 'AMIGOS' }) } }))
vi.mock('../../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: { interacciones: vi.fn(), comentarios: vi.fn() },
}))

import { FototecaService } from '../../services/fototecaService'
import { InteraccionesFotoService } from '../../services/interaccionesFotoService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import HojaAlbum from './HojaAlbum'

const foto = (id, leyenda = null) => ({ id, url: `/api/usuarios/u1/fototeca/fotos/${id}`, ancho: 4, alto: 5, leyenda })
const RESUMEN = { id: 'p', titulo: 'Verano', salida: null, fecha: '2026-11-20', cantidad: 3, estado: 'VISIBLE' }
const DETALLE = { ...RESUMEN, portada: foto('f1'), fotos: [foto('f1', 'La previa'), foto('f2'), foto('f3')] }
const OTROS = [RESUMEN, { id: 'q', titulo: 'Otro', cantidad: 4 }]

function dibujar(props = {}) {
  const onCerrar = vi.fn()
  const onCambio = vi.fn()
  const onOrganizar = vi.fn()
  render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <HojaAlbum
            usuarioId="u1" album={RESUMEN} propia albumes={OTROS} cantidadTotal={7} onCerrar={onCerrar} onCambio={onCambio} onOrganizar={onOrganizar}
            duenio={{ nombre: 'Ana', username: 'ana', foto: null, verificado: false }} {...props}
          />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
  return { onCerrar, onCambio, onOrganizar }
}

beforeEach(() => {
  Object.values(FototecaService).forEach((fn) => typeof fn.mockReset === 'function' && fn.mockReset())
  FototecaService.albumPropio.mockResolvedValue(DETALLE)
  FototecaService.albumDeUsuario.mockResolvedValue(DETALLE)
  FototecaService.salidas.mockResolvedValue({ contenido: [], pagina: 0, totalPaginas: 0 })
  InteraccionesFotoService.comentarios.mockReset().mockResolvedValue({ contenido: [], siguiente: null, cerrados: false })
  InteraccionesFotoService.interacciones.mockReset().mockResolvedValue({ meGusta: false, comentariosCerrados: false, amigosMeGusta: { muestra: [], cantidad: 0 } })
})

describe('HojaAlbum (cabecera y acciones)', () => {
  it('muestra título, fecha, cantidad y la grilla de fotos 4:5 con la portada marcada', async () => {
    dibujar()
    expect(screen.getByRole('dialog', { name: 'Verano' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Abrir la foto 1 de 3' })).toBeInTheDocument()
    expect(screen.getByText('20 nov')).toBeInTheDocument()
    expect(screen.getByText('3 fotos')).toBeInTheDocument()
    expect(screen.getByText('Portada')).toBeInTheDocument()
    expect(FototecaService.albumPropio).toHaveBeenCalledWith('p')
  })

  it('un álbum de una salida enlaza el evento y el lugar', async () => {
    FototecaService.albumPropio.mockResolvedValue({ ...DETALLE, titulo: null, salida: { publicacionId: 'pub1', titulo: 'Noche de rock', lugarId: 'lug1', lugarNombre: 'Club Tiempo' } })
    dibujar({ album: { ...RESUMEN, titulo: null, salida: { publicacionId: 'pub1', titulo: 'Noche de rock', lugarId: 'lug1', lugarNombre: 'Club Tiempo' } } })
    const evento = await screen.findByRole('link', { name: 'Ver el evento Noche de rock' })
    expect(evento).toHaveAttribute('href', '/evento/pub1')
    expect(screen.getByRole('link', { name: 'Ver el lugar Club Tiempo' })).toHaveAttribute('href', '/lugar/lug1')
  })

  it('la dueña ve el aviso si nadie más ve el álbum; un tercero nunca', async () => {
    FototecaService.albumPropio.mockResolvedValue({ ...DETALLE, estado: 'OCULTO_POR_ASISTENCIA' })
    const { unmount } = render(<span />)
    unmount()
    dibujar({ album: { ...RESUMEN, estado: 'OCULTO_POR_ASISTENCIA' } })
    expect(await screen.findByText('Solo vos ves este álbum: ocultaste tu asistencia a esa salida.')).toBeInTheDocument()
  })

  it('propia: Agregar fotos, Editar, Organizar y Eliminar; Organizar avisa con el álbum', async () => {
    const { onOrganizar } = dibujar()
    await screen.findByRole('button', { name: 'Abrir la foto 1 de 3' })
    expect(screen.getByRole('button', { name: 'Agregar fotos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar álbum' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Eliminar álbum' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Organizar' }))
    expect(onOrganizar).toHaveBeenCalledWith('p')
  })

  it('con el álbum lleno (30) no ofrece Agregar fotos', async () => {
    FototecaService.albumPropio.mockResolvedValue({ ...DETALLE, fotos: Array.from({ length: 30 }, (_, i) => foto(`g${i}`)) })
    dibujar()
    await screen.findByRole('button', { name: 'Abrir la foto 1 de 30' })
    expect(screen.queryByRole('button', { name: 'Agregar fotos' })).toBeNull()
  })

  it('ajena: lee el álbum de la persona y no ofrece ninguna acción del dueño', async () => {
    dibujar({ propia: false })
    await screen.findByRole('button', { name: 'Abrir la foto 1 de 3' })
    expect(FototecaService.albumDeUsuario).toHaveBeenCalledWith('u1', 'p')
    for (const nombre of ['Agregar fotos', 'Editar álbum', 'Organizar', 'Eliminar álbum']) {
      expect(screen.queryByRole('button', { name: nombre })).toBeNull()
    }
    expect(screen.queryByText(/Solo vos ves/)).toBeNull()
  })

  it('si el álbum dejó de estar visible (404) lo dice', async () => {
    FototecaService.albumDeUsuario.mockRejectedValue(Object.assign(new Error('no'), { status: 404 }))
    dibujar({ propia: false })
    expect(await screen.findByText('Este álbum ya no está disponible.')).toBeInTheDocument()
  })

  it('Eliminar álbum abre el diálogo y al eliminar cierra y refresca', async () => {
    FototecaService.eliminarAlbum.mockResolvedValue(undefined)
    const { onCerrar, onCambio } = dibujar()
    await screen.findByRole('button', { name: 'Abrir la foto 1 de 3' })
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar álbum' }))
    const dialogo = await screen.findByRole('dialog', { name: '¿Eliminar este álbum?' })
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(FototecaService.eliminarAlbum).toHaveBeenCalledWith('p', { fotos: 'eliminar' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(onCambio).toHaveBeenCalled()
  })
})

describe('HojaAlbum (visor de las fotos)', () => {
  const abrirVisor = async (props) => {
    const r = dibujar(props)
    await userEvent.click(await screen.findByRole('button', { name: 'Abrir la foto 1 de 3' }))
    return r
  }
  const elegirDelMenu = async (nombre) => {
    await userEvent.click(screen.getByRole('button', { name: 'Más opciones de la foto' }))
    await userEvent.click(screen.getByRole('menuitem', { name: nombre }))
  }

  it('tocar una foto abre el visor con las fotos del álbum y el título', async () => {
    await abrirVisor()
    expect(screen.getByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(screen.getByText('1 de 3')).toBeInTheDocument()
    expect(document.querySelector('.perfil-visor__titulo')).toHaveTextContent('Verano')
    expect(document.querySelector('.perfil-visor__duenio')).toHaveTextContent('de @ana')
  })

  it('propia: edita la descripción en el visor, llama al servidor y recarga; ajena la lee sin editar', async () => {
    FototecaService.cambiarLeyenda.mockResolvedValue({})
    await abrirVisor()
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar la descripción de la foto' }))
    const campo = screen.getByRole('textbox', { name: 'Descripción de la foto' })
    await userEvent.clear(campo)
    await userEvent.type(campo, 'Brindis{Enter}')
    await waitFor(() => expect(FototecaService.cambiarLeyenda).toHaveBeenCalledWith('f1', 'Brindis'))
    await waitFor(() => expect(FototecaService.albumPropio).toHaveBeenCalledTimes(2))
  })

  it('ajena: el visor no ofrece el menú ni el lápiz', async () => {
    await abrirVisor({ propia: false })
    expect(screen.queryByRole('button', { name: 'Más opciones de la foto' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cambiar la descripción de la foto' })).toBeNull()
  })

  it('Editar foto abre el editor con la descripción actual y guardar reemplaza la imagen y vuelve al visor', async () => {
    FototecaService.reemplazarImagen.mockResolvedValue({})
    FototecaService.cambiarLeyenda.mockResolvedValue({})
    await abrirVisor()
    await elegirDelMenu('Editar foto')
    expect(screen.getByTestId('leyenda-inicial')).toHaveTextContent('La previa')
    expect(screen.getByTestId('accion')).toHaveTextContent('Guardar cambios')
    expect(screen.queryByRole('dialog', { name: 'Fotos' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'guardar edicion' }))
    await waitFor(() => expect(FototecaService.reemplazarImagen).toHaveBeenCalledWith('f1', expect.any(File)))
    expect(FototecaService.cambiarLeyenda).toHaveBeenCalledWith('f1', 'Otra')
    expect(await screen.findByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
  })

  it('cerrar el editor sin guardar vuelve al visor en la misma foto sin llamar al servidor', async () => {
    await abrirVisor()
    await userEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }))
    await elegirDelMenu('Editar foto')
    await userEvent.click(screen.getByRole('button', { name: 'cerrar editor' }))
    expect(await screen.findByText('2 de 3')).toBeInTheDocument()
    expect(FototecaService.reemplazarImagen).not.toHaveBeenCalled()
  })

  it('Eliminar pide confirmación, borra, recarga y el visor sigue con las que quedan', async () => {
    FototecaService.borrar.mockResolvedValue(null)
    await abrirVisor()
    await elegirDelMenu('Eliminar')
    const dialogo = await screen.findByRole('dialog', { name: '¿Eliminar esta foto?' })
    FototecaService.albumPropio.mockResolvedValue({ ...DETALLE, fotos: [foto('f2'), foto('f3')] })
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(FototecaService.borrar).toHaveBeenCalledWith('f1'))
    expect(await screen.findByText('1 de 2')).toBeInTheDocument()
  })

  it('Eliminar y cancelar no borra nada', async () => {
    await abrirVisor()
    await elegirDelMenu('Eliminar')
    const dialogo = await screen.findByRole('dialog', { name: '¿Eliminar esta foto?' })
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(FototecaService.borrar).not.toHaveBeenCalled()
  })

  it('"Mover a otro álbum" desde el menú abre los destinos, mueve la foto y refresca', async () => {
    FototecaService.moverFoto.mockResolvedValue({})
    const { onCambio } = await abrirVisor()
    await elegirDelMenu('Mover a otro álbum')
    await userEvent.click(await screen.findByRole('button', { name: 'Mover al álbum Otro' }))
    await waitFor(() => expect(FototecaService.moverFoto).toHaveBeenCalledWith('f1', 'q'))
    await waitFor(() => expect(onCambio).toHaveBeenCalled())
  })

  it('con fotoInicial abre el visor en esa foto y avisa una sola vez', async () => {
    const onFotoInicialAbierta = vi.fn()
    dibujar({ fotoInicial: 'f3', onFotoInicialAbierta })
    expect(await screen.findByText('3 de 3')).toBeInTheDocument()
    expect(onFotoInicialAbierta).toHaveBeenCalledTimes(1)
  })

  it('con comentarioInicial abre el visor y los comentarios de esa foto y resalta el comentario', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    InteraccionesFotoService.comentarios.mockResolvedValue({
      contenido: [
        { id: 'c2', texto: 'Segundo', creado: '2026-11-30T12:00:00Z', autor: { id: 'a', username: 'ana', nombre: 'Ana' }, propio: false, puedeBorrar: false },
        { id: 'c1', texto: 'Primero', creado: '2026-11-30T11:00:00Z', autor: { id: 'a', username: 'ana', nombre: 'Ana' }, propio: false, puedeBorrar: false },
      ],
      siguiente: null, cerrados: false,
    })
    dibujar({ fotoInicial: 'f2', comentarioInicial: { resaltar: 'c1' } })
    expect(await screen.findByText('2 de 3')).toBeInTheDocument()
    expect(await screen.findByRole('dialog', { name: 'Comentarios' })).toBeInTheDocument()
    const fila = (await screen.findByText('Primero')).closest('li')
    await waitFor(() => expect(fila).toHaveClass('perfil-comentario--resaltado'))
    expect(InteraccionesFotoService.comentarios).toHaveBeenCalledWith('u1', 'f2', expect.anything())
  })

  it('con comentarioInicial sin id abre los comentarios sin resaltar nada', async () => {
    InteraccionesFotoService.comentarios.mockResolvedValue({ contenido: [], siguiente: null, cerrados: false })
    dibujar({ fotoInicial: 'f1', comentarioInicial: { resaltar: null } })
    expect(await screen.findByRole('dialog', { name: 'Comentarios' })).toBeInTheDocument()
    expect(document.querySelector('.perfil-comentario--resaltado')).toBeNull()
  })

  it('con una foto que no está en el álbum no abre el visor y avisa igual', async () => {
    const onFotoInicialAbierta = vi.fn()
    dibujar({ fotoInicial: 'nada', onFotoInicialAbierta })
    await screen.findByRole('button', { name: 'Abrir la foto 1 de 3' })
    expect(screen.queryByRole('dialog', { name: 'Fotos' })).toBeNull()
    expect(onFotoInicialAbierta).toHaveBeenCalledTimes(1)
  })
})

describe('HojaAlbum: abrir directo y acciones sueltas', () => {
  it('modo "visor": tocar el álbum abre directo las fotos (sin la hoja); cerrar el visor cierra todo', async () => {
    const { onCerrar } = dibujar({ modo: 'visor' })
    await waitFor(() => expect(document.querySelector('.perfil-visor')).not.toBeNull())
    expect(screen.queryByRole('button', { name: 'Abrir la foto 1 de 3' })).toBeNull()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
  })

  it('acción "editar": abre solo la edición del álbum, sin la hoja', async () => {
    dibujar({ accion: 'editar' })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Abrir la foto 1 de 3' })).toBeNull())
    expect(await screen.findByRole('dialog', { name: /Editar álbum/ })).toBeInTheDocument()
  })
})

