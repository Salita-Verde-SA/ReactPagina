import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/fototecaService', () => ({ FototecaService: { subir: vi.fn(), crearAlbum: vi.fn(), salidas: vi.fn() } }))
vi.mock('../../services/borradoresService', () => ({ BorradoresService: { crear: vi.fn() } }))
vi.mock('../../services/UserService', () => ({ UserService: { privacidad: vi.fn() } }))
vi.mock('../../utils/imagenFototeca', () => ({ prepararFoto: vi.fn(async (f) => f) }))
// El editor tiene su propio test: aca se reemplaza por uno minimo que expone lo que SubirFotos le pasa.
vi.mock('./EditorFoto', () => ({
  default: (p) => (
    <div role="dialog" aria-label={p.titulo}>
      <span data-testid="accion">{p.accion}</span>
      <span data-testid="lote">{p.lote.map((i) => i.nombre).join(',')}</span>
      <span data-testid="indice">{p.indiceLote}</span>
      <span data-testid="saltar">{String(p.permitirSaltar)}</span>
      <button type="button" onClick={() => p.onConfirmar({ archivo: new File(['e'], `editada-${p.nombre}.webp`), leyenda: `L-${p.nombre}` })}>
        confirmar edicion
      </button>
      <button type="button" onClick={() => p.onGuardarBorrador({ imagen: new File(['o'], `orig-${p.nombre}`), miniatura: new File(['m'], 'm.webp'), estado: { v: 1, nombre: p.nombre } }).catch(() => {})}>
        guardar borrador
      </button>
      <button type="button" onClick={p.onCerrar}>
        cerrar editor
      </button>
      <button type="button" onClick={() => p.onAgregar([new File(['n'], 'extra.jpg', { type: 'image/jpeg' })])}>
        agregar desde editor
      </button>
    </div>
  ),
}))

import { FototecaService } from '../../services/fototecaService'
import { BorradoresService } from '../../services/borradoresService'
import { UserService } from '../../services/UserService'
import { ToastProvider } from '../feedback/Toast'
import SubirFotos from './SubirFotos'

const archivo = (nombre, tipo = 'image/jpeg') => new File(['x'], nombre, { type: tipo })

function renderHoja({ lugares = 30, onSubidas = vi.fn(), onCerrar = vi.fn(), onBorradorGuardado = vi.fn() } = {}) {
  render(
    <MemoryRouter>
      <ToastProvider>
        <SubirFotos album={{ id: 'a1', titulo: 'Noche', cantidad: 30 - lugares }} onSubidas={onSubidas} onCerrar={onCerrar} onBorradorGuardado={onBorradorGuardado} />
      </ToastProvider>
    </MemoryRouter>
  )
  return { onSubidas, onCerrar, onBorradorGuardado }
}

const campo = () => document.querySelector('input[type="file"]')
const confirmarEdicion = () => userEvent.click(screen.getByRole('button', { name: 'confirmar edicion' }))

beforeEach(() => {
  FototecaService.subir.mockReset().mockResolvedValue({ id: 'f' })
  BorradoresService.crear.mockReset().mockResolvedValue({ id: 'b1' })
  UserService.privacidad.mockReset().mockResolvedValue({ audienciaActividad: 'AMIGOS' })
  FototecaService.crearAlbum.mockReset().mockResolvedValue({ id: 'nuevo', titulo: 'Cumple', cantidad: 0 })
  FototecaService.salidas.mockReset().mockResolvedValue({ contenido: [], pagina: 0, totalPaginas: 0 })
})

describe('SubirFotos', () => {
  it('es una hoja con selección múltiple de JPG, PNG y WebP', () => {
    renderHoja()
    expect(screen.getByRole('dialog', { name: 'Agregar fotos' })).toBeInTheDocument()
    expect(campo()).toHaveAttribute('multiple')
    expect(campo()).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp')
  })

  it('avisa quiénes ven las fotos, con enlace a Privacidad', async () => {
    renderHoja()
    expect(await screen.findByText('Las ven: tus amigos.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cambiar en Privacidad' })).toHaveAttribute('href', '/configuracion/privacidad')
  })

  it('tiene un único botón primario ("Subir"), deshabilitado sin archivos', () => {
    renderHoja()
    const subir = screen.getByRole('button', { name: 'Subir' })
    expect(subir).toBeDisabled()
    expect(subir.className).toContain('ui-boton--primario')
    expect(document.querySelectorAll('.ui-boton--primario')).toHaveLength(1)
  })

  it('recorta a los lugares libres y avisa', async () => {
    renderHoja({ lugares: 2 })
    expect(screen.getByText('Podés agregar 2 fotos más.')).toBeInTheDocument()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg'), archivo('c.jpg')])
    expect(screen.getByTestId('lote')).toHaveTextContent('a.jpg,b.jpg')
    await userEvent.click(screen.getByRole('button', { name: 'cerrar editor' }))
    expect(screen.getByText('Solo entran 2: dejamos las primeras.')).toBeInTheDocument()
  })
})

describe('SubirFotos (editor por foto)', () => {
  it('al elegir una foto se abre el editor con "Saltar edicion" y el boton final "Subir"', async () => {
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    expect(screen.getByRole('dialog', { name: 'Editar foto' })).toBeInTheDocument()
    expect(screen.getByTestId('accion')).toHaveTextContent('Subir')
    expect(screen.getByTestId('saltar')).toHaveTextContent('true')
    // el editor reemplaza a la hoja mientras esta abierto: solo un dialogo
    expect(screen.queryByRole('dialog', { name: 'Agregar fotos' })).toBeNull()
  })

  it('con varias fotos edita de a una: "Siguiente" y despues "Subir", con el lote y la posicion', async () => {
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg')])
    expect(screen.getByRole('dialog', { name: 'Editar foto 1 de 2' })).toBeInTheDocument()
    expect(screen.getByTestId('accion')).toHaveTextContent('Siguiente')
    expect(screen.getByTestId('lote')).toHaveTextContent('a.jpg,b.jpg')
    expect(screen.getByTestId('indice')).toHaveTextContent('0')
    await confirmarEdicion()
    expect(screen.getByRole('dialog', { name: 'Editar foto 2 de 2' })).toBeInTheDocument()
    expect(screen.getByTestId('accion')).toHaveTextContent('Subir')
    expect(screen.getByTestId('indice')).toHaveTextContent('1')
    expect(FototecaService.subir).not.toHaveBeenCalled()
  })

  it('al confirmar la ultima sube la tanda con los archivos y descripciones editados, avisa, refresca y cierra', async () => {
    const { onSubidas, onCerrar } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg')])
    await confirmarEdicion()
    await confirmarEdicion()
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(onSubidas).toHaveBeenCalled()
    expect(FototecaService.subir).toHaveBeenCalledTimes(2)
    const [primera, segunda] = FototecaService.subir.mock.calls
    expect(primera[0].name).toBe('editada-a.jpg.webp')
    expect(primera[1]).toBe('L-a.jpg')
    expect(segunda[0].name).toBe('editada-b.jpg.webp')
    expect(await screen.findByText('Listo, subiste tus fotos.')).toBeInTheDocument()
  })

  it('agregar desde el editor suma la foto a la tanda', async () => {
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    await userEvent.click(screen.getByRole('button', { name: 'agregar desde editor' }))
    expect(screen.getByTestId('lote')).toHaveTextContent('a.jpg,extra.jpg')
    expect(screen.getByTestId('accion')).toHaveTextContent('Siguiente')
  })

  it('cerrar el editor descarta lo que falta editar y deja las ya editadas listas para subir', async () => {
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg')])
    await confirmarEdicion()
    await userEvent.click(screen.getByRole('button', { name: 'cerrar editor' }))
    expect(screen.getByRole('dialog', { name: 'Agregar fotos' })).toBeInTheDocument()
    expect(screen.getByText('a.jpg')).toBeInTheDocument()
    expect(screen.queryByText('b.jpg')).toBeNull()
    expect(FototecaService.subir).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Subir' })).toBeEnabled()
  })

  it('sin editar nada, cerrar el editor vuelve al selector vacio', async () => {
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    await userEvent.click(screen.getByRole('button', { name: 'cerrar editor' }))
    expect(screen.getByRole('button', { name: 'Subir' })).toBeDisabled()
    expect(screen.queryByText('a.jpg')).toBeNull()
  })
})

describe('SubirFotos (subida)', () => {
  it('lista la foto editada con su descripcion (maximo 140) y permite quitarla', async () => {
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.png', 'image/png')])
    await confirmarEdicion()
    await userEvent.click(screen.getByRole('button', { name: 'cerrar editor' }))
    const leyenda = screen.getByRole('textbox')
    expect(leyenda).toHaveValue('L-a.jpg')
    expect(leyenda).toHaveAttribute('maxlength', '140')
    await userEvent.click(screen.getByRole('button', { name: 'Quitar a.jpg' }))
    expect(screen.queryByText('a.jpg')).toBeNull()
  })

  it('sube con barra de progreso por archivo (progressbar con aria-valuenow)', async () => {
    let avanzar
    FototecaService.subir.mockImplementation((_a, _l, { onProgreso }) => new Promise((resolver) => {
      avanzar = () => {
        onProgreso(0.4)
        return resolver({ id: 'f' })
      }
    }))
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    await confirmarEdicion()
    const barra = await screen.findByRole('progressbar', { name: 'Subiendo a.jpg' })
    expect(barra).toHaveAttribute('aria-valuemin', '0')
    expect(barra).toHaveAttribute('aria-valuemax', '100')
    expect(barra).toHaveAttribute('aria-valuenow', '0')
    avanzar()
  })

  it('un error queda en su archivo con el motivo, no cierra y deja reintentar', async () => {
    FototecaService.subir
      .mockRejectedValueOnce(Object.assign(new Error('x'), { status: 413 }))
      .mockResolvedValueOnce({ id: 'f' })
    const { onSubidas, onCerrar } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg')])
    await confirmarEdicion()
    await confirmarEdicion()
    expect(await screen.findByText('La foto pesa demasiado. El máximo es 5 MB.')).toBeInTheDocument()
    expect(onSubidas).toHaveBeenCalled()
    expect(onCerrar).not.toHaveBeenCalled()
    FototecaService.subir.mockResolvedValue({ id: 'f' })
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
  })

  it('Cancelar sin subir cierra la hoja', async () => {
    const { onCerrar } = renderHoja()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCerrar).toHaveBeenCalled()
    expect(within(document.body).queryByRole('progressbar')).toBeNull()
  })

  it('Cancelar durante la subida aborta sin cerrar', async () => {
    let señal
    FototecaService.subir.mockImplementation((_a, _l, { signal }) => new Promise((_, rechazar) => {
      señal = signal
      signal.addEventListener('abort', () => rechazar(new DOMException('x', 'AbortError')))
    }))
    const { onCerrar } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    await confirmarEdicion()
    await screen.findByRole('progressbar')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(señal.aborted).toBe(true))
    expect(onCerrar).not.toHaveBeenCalled()
  })
})

describe('SubirFotos (guardar como borrador)', () => {
  it('guarda el original y el estado como borrador, saca esa foto de la tanda y sigue con la proxima', async () => {
    const { onBorradorGuardado, onCerrar } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg')])
    expect(screen.getByRole('dialog', { name: 'Editar foto 1 de 2' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'guardar borrador' }))
    await waitFor(() => expect(BorradoresService.crear).toHaveBeenCalledTimes(1))
    const datos = BorradoresService.crear.mock.calls[0][0]
    expect(datos.imagen.name).toBe('orig-a.jpg')
    expect(datos.estado).toEqual({ v: 1, nombre: 'a.jpg' })
    expect(await screen.findByText('Guardamos el borrador.')).toBeInTheDocument()
    expect(onBorradorGuardado).toHaveBeenCalledTimes(1)
    // ahora se edita la que quedaba, ya como la unica
    expect(await screen.findByRole('dialog', { name: 'Editar foto' })).toBeInTheDocument()
    expect(screen.getByTestId('lote')).toHaveTextContent('b.jpg')
    expect(screen.getByTestId('lote')).not.toHaveTextContent('a.jpg')
    expect(onCerrar).not.toHaveBeenCalled()
    expect(FototecaService.subir).not.toHaveBeenCalled()
  })

  it('con una sola foto, guardar el borrador cierra la hoja', async () => {
    const { onCerrar, onBorradorGuardado } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    await userEvent.click(screen.getByRole('button', { name: 'guardar borrador' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(onBorradorGuardado).toHaveBeenCalled()
    expect(FototecaService.subir).not.toHaveBeenCalled()
  })

  it('si no se puede guardar, la foto sigue en el editor y no se cierra nada', async () => {
    BorradoresService.crear.mockRejectedValue(Object.assign(new Error('Llegaste al máximo de 20 borradores'), { status: 409 }))
    const { onCerrar, onBorradorGuardado } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    await userEvent.click(screen.getByRole('button', { name: 'guardar borrador' }))
    await waitFor(() => expect(BorradoresService.crear).toHaveBeenCalled())
    expect(screen.getByRole('dialog', { name: 'Editar foto' })).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
    expect(onBorradorGuardado).not.toHaveBeenCalled()
  })

  it('las fotos se suben al álbum elegido (albumId en cada subida)', async () => {
    renderHoja()
    await userEvent.upload(campo(), archivo('a.jpg'))
    await confirmarEdicion()
    await waitFor(() => expect(FototecaService.subir).toHaveBeenCalled())
    expect(FototecaService.subir.mock.calls[0][2].albumId).toBe('a1')
  })

  it('el tope por álbum limita las fotos (28 de 30 deja 2) y lo dice', () => {
    renderHoja({ lugares: 2 })
    expect(screen.getByText('Podés agregar 2 fotos más.')).toBeInTheDocument()
    expect(screen.getByText('Álbum: Noche')).toBeInTheDocument()
  })
})

describe('SubirFotos (paso del álbum)', () => {
  const renderSinAlbum = (props = {}) =>
    render(
      <MemoryRouter>
        <ToastProvider>
          <SubirFotos albumes={[{ id: 'p', titulo: 'Verano', cantidad: 5, fecha: '2026-11-01' }, { id: 'q', titulo: 'Lleno', cantidad: 30 }]} onCerrar={() => {}} {...props} />
        </ToastProvider>
      </MemoryRouter>
    )

  it('sin álbum empieza por "¿De qué salida son?" con salidas, álbumes (los llenos deshabilitados) y "Nuevo álbum"', async () => {
    FototecaService.salidas.mockResolvedValue({
      contenido: [{ publicacionId: 'pub1', titulo: 'Noche de rock', fechaEvento: '2026-11-10T22:00:00', lugarNombre: 'Club', oculta: false, albumId: null }],
      pagina: 0, totalPaginas: 1,
    })
    renderSinAlbum()
    expect(await screen.findByText('Noche de rock')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '¿De qué salida son?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Verano/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Lleno/ })).toBeDisabled()
    expect(screen.getByRole('heading', { name: 'Nuevo álbum' })).toBeInTheDocument()
  })

  it('elegir una salida sin álbum lo crea vinculado y pasa a elegir las fotos', async () => {
    FototecaService.salidas.mockResolvedValue({
      contenido: [{ publicacionId: 'pub1', titulo: 'Noche de rock', fechaEvento: '2026-11-10T22:00:00', lugarNombre: 'Club', oculta: false, albumId: null }],
      pagina: 0, totalPaginas: 1,
    })
    FototecaService.crearAlbum.mockResolvedValue({ id: 'nuevo', titulo: null, salida: { titulo: 'Noche de rock' }, cantidad: 0 })
    renderSinAlbum()
    await userEvent.click(await screen.findByRole('button', { name: /Noche de rock/ }))
    expect(await screen.findByText('Álbum: Noche de rock')).toBeInTheDocument()
    expect(FototecaService.crearAlbum).toHaveBeenCalledWith({ publicacionId: 'pub1' })
  })

  it('con una salida de asistencia oculta avisa que solo la dueña verá el álbum', async () => {
    FototecaService.salidas.mockResolvedValue({
      contenido: [{ publicacionId: 'pub1', titulo: 'Noche de rock', fechaEvento: '2026-11-10T22:00:00', lugarNombre: 'Club', oculta: true, albumId: null }],
      pagina: 0, totalPaginas: 1,
    })
    renderSinAlbum()
    await userEvent.click(await screen.findByRole('button', { name: /Noche de rock/ }))
    expect(await screen.findByText(/solo vos vas a ver este álbum/)).toBeInTheDocument()
  })

  it('un álbum nuevo con título se crea libre', async () => {
    renderSinAlbum()
    await userEvent.type(await screen.findByLabelText('Título del álbum'), 'Cumple')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByText('Álbum: Cumple')).toBeInTheDocument()
    expect(FototecaService.crearAlbum).toHaveBeenCalledWith({ titulo: 'Cumple' })
  })
})
