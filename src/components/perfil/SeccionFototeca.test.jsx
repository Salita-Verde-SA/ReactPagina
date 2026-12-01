import { useState } from 'react'
import { beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: { mia: vi.fn(), deUsuario: vi.fn(), albumPropio: vi.fn(), albumDeUsuario: vi.fn(), albumDeFoto: vi.fn(), salidas: vi.fn(), crearAlbum: vi.fn(), moverFoto: vi.fn(), editarAlbum: vi.fn(), cambiarLeyenda: vi.fn(), reemplazarImagen: vi.fn(), borrar: vi.fn(), subir: vi.fn(), urlFoto: (f) => `/api${f.url.replace(/^\/api/, '')}` },
}))
// El editor tiene su propio test: aca se reemplaza por uno minimo que expone lo que la seccion le pasa.
vi.mock('./EditorFoto', () => ({
  default: (p) => (
    <div role="dialog" aria-label="Editor de prueba">
      <span data-testid="fuente">{String(p.fuente)}</span>
      <span data-testid="accion">{p.accion}</span>
      <span data-testid="leyenda-inicial">{p.leyendaInicial}</span>
      <span data-testid="saltar">{String(Boolean(p.permitirSaltar))}</span>
      <button type="button" onClick={() => p.onConfirmar({ archivo: new File(['e'], 'nueva.webp'), leyenda: 'Otra' }).catch(() => {})}>
        guardar edicion
      </button>
      <button type="button" onClick={() => p.onConfirmar({ archivo: new File(['e'], 'nueva.webp'), leyenda: 'Vieja' }).catch(() => {})}>
        guardar sin cambiar leyenda
      </button>
      <span data-testid="borrador">{p.borrador ? p.borrador.id : ''}</span>
      {p.onGuardarBorrador && (
        <button type="button" onClick={() => p.onGuardarBorrador({ miniatura: new File(['m'], 'mini.webp'), estado: { v: 1, zoom: 2 } }).catch(() => {})}>
          guardar borrador
        </button>
      )}
      <button type="button" onClick={p.onCerrar}>
        cerrar editor
      </button>
    </div>
  ),
}))
vi.mock('../../services/borradoresService', () => ({
  BorradoresService: {
    listar: vi.fn(),
    actualizar: vi.fn(),
    borrar: vi.fn(),
    urlImagen: (b) => `/api${b.imagen.replace(/^\/api/, '')}`,
    urlMiniatura: (b) => `/api${(b.miniatura ?? b.imagen).replace(/^\/api/, '')}`,
  },
}))
vi.mock('../../services/UserService', () => ({ UserService: { privacidad: vi.fn() } }))
vi.mock('../../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: { interacciones: vi.fn(), comentarios: vi.fn() },
}))

import { FototecaService } from '../../services/fototecaService'
import { BorradoresService } from '../../services/borradoresService'
import { UserService } from '../../services/UserService'
import { InteraccionesFotoService } from '../../services/interaccionesFotoService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import SeccionFototeca from './SeccionFototeca'

const LAPIZ = 'Cambiar el nombre de la sección'
const foto = (id, leyenda = null) => ({ id, url: `/api/usuarios/u1/fototeca/fotos/${id}`, ancho: 4, alto: 3, leyenda })
const album = (id, extra = {}) => ({
  id, titulo: `Álbum ${id}`, salida: null, fecha: '2026-11-20', cantidad: 2, portada: foto(`${id}-1`, 'La previa'),
  primeras: [foto(`${id}-1`, 'La previa'), foto(`${id}-2`)], estado: 'VISIBLE', ...extra,
})
const mia = (albumes, extra = {}) => ({ titulo: 'Fototeca', cantidad: albumes.reduce((s, a) => s + a.cantidad, 0), maximo: 200, maximoPorAlbum: 30, maximoAlbumes: 50, albumes, ...extra })

/** Padre mínimo: guarda el título que devuelve `onGuardar`, como hace la página de perfil. */
function Contenedor({ inicial, onGuardar, ...resto }) {
  const [titulo, setTitulo] = useState(inicial)
  return <SeccionFototeca titulo={titulo} onGuardar={async (t) => setTitulo(await onGuardar(t))} {...resto} />
}

function renderSeccion({ titulo = 'Fototeca', onGuardar = vi.fn().mockImplementation(async (t) => t || 'Fototeca'), ...resto } = {}) {
  render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <Contenedor inicial={titulo} onGuardar={onGuardar} {...resto} />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
  return { onGuardar }
}

beforeEach(() => {
  Object.values(FototecaService).forEach((fn) => typeof fn.mockReset === 'function' && fn.mockReset())
  FototecaService.salidas.mockResolvedValue({ contenido: [], pagina: 0, totalPaginas: 0 })
  UserService.privacidad.mockReset().mockResolvedValue({ audienciaActividad: 'AMIGOS' })
  Object.values(BorradoresService).forEach((fn) => typeof fn.mockReset === 'function' && fn.mockReset())
  BorradoresService.listar.mockResolvedValue({ borradores: [], maximo: 20 })
  InteraccionesFotoService.comentarios.mockReset().mockResolvedValue({ contenido: [], siguiente: null, cerrados: false })
  InteraccionesFotoService.interacciones.mockReset().mockResolvedValue({ meGusta: false, comentariosCerrados: false, amigosMeGusta: { muestra: [], cantidad: 0 } })
})

describe('SeccionFototeca (propia, título)', () => {
  it('muestra el título por defecto como h2 y el estado vacío accionable', () => {
    renderSeccion({ propia: true })
    expect(screen.getByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
    expect(screen.getByText('Todavía no armaste ningún álbum.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar fotos' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Organizar' })).toBeNull()
  })

  it('muestra un título personalizado', () => {
    renderSeccion({ propia: true, titulo: 'Mis fotitos' })
    expect(screen.getByRole('heading', { level: 2, name: 'Mis fotitos' })).toBeInTheDocument()
  })

  it('el lápiz abre un campo con el título actual, enfocado y con máximo 30', async () => {
    renderSeccion({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    const campo = screen.getByRole('textbox', { name: 'Nombre de la sección' })
    expect(campo).toHaveValue('Fototeca')
    expect(campo).toHaveAttribute('maxlength', '30')
    expect(campo).toHaveFocus()
  })

  it('guarda con el botón, recortado, y muestra el título que devuelve el servidor', async () => {
    const { onGuardar } = renderSeccion({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    const campo = screen.getByRole('textbox', { name: 'Nombre de la sección' })
    await userEvent.clear(campo)
    await userEvent.type(campo, '  Mis fotitos ')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nombre' }))
    await waitFor(() => expect(onGuardar).toHaveBeenCalledWith('Mis fotitos'))
    expect(await screen.findByRole('heading', { level: 2, name: 'Mis fotitos' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByRole('button', { name: LAPIZ })).toHaveFocus()
  })

  it('Enter guarda', async () => {
    const { onGuardar } = renderSeccion({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), ' 2{Enter}')
    await waitFor(() => expect(onGuardar).toHaveBeenCalledWith('Fototeca 2'))
  })

  it('Escape y el botón cancelar descartan el cambio sin llamar al servidor', async () => {
    const { onGuardar } = renderSeccion({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), 'xx{Escape}')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByRole('button', { name: LAPIZ })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), 'yy')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
    expect(onGuardar).not.toHaveBeenCalled()
  })

  it('si no cambió nada, cierra sin llamar al servidor', async () => {
    const { onGuardar } = renderSeccion({ propia: true, titulo: 'Mis fotitos' })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nombre' }))
    expect(onGuardar).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('en blanco restablece el título por defecto (envía vacío)', async () => {
    const { onGuardar } = renderSeccion({ propia: true, titulo: 'Mis fotitos' })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.clear(screen.getByRole('textbox', { name: 'Nombre de la sección' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nombre' }))
    await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(''))
    expect(await screen.findByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
  })

  it('si el servidor falla, sigue editando y muestra el error', async () => {
    const onGuardar = vi.fn().mockRejectedValue(new Error('El título no puede superar los 30 caracteres'))
    renderSeccion({ propia: true, onGuardar })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), 'x{Enter}')
    expect(await screen.findByText('El título no puede superar los 30 caracteres')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nombre de la sección' })).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('SeccionFototeca (álbumes)', () => {
  it('propia: fila de mazos con la portada, chip de título y fecha, y la ficha "Agregar fotos"', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p'), album('q', { titulo: null, salida: { publicacionId: 'x', titulo: 'Noche de rock' } })]))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    const fila = await screen.findByRole('list', { name: 'Álbumes de fotos' })
    expect(within(fila).getByRole('button', { name: 'Abrir álbum Álbum p, 2 fotos' })).toBeInTheDocument()
    expect(within(fila).getByText('Noche de rock')).toBeInTheDocument()
    expect(within(fila).getAllByText('20 nov')).toHaveLength(2)
    expect(within(fila).getByRole('button', { name: 'Agregar fotos' })).toBeInTheDocument()
    const imagenes = within(fila).getAllByRole('img')
    expect(imagenes[0]).toHaveAttribute('src', '/api/usuarios/u1/fototeca/fotos/p-1')
    expect(imagenes[0]).toHaveAttribute('loading', 'lazy')
  })

  it('la ficha "Agregar fotos" es el primer ítem de la misma fila que los mazos', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    const fila = await screen.findByRole('list', { name: 'Álbumes de fotos' })
    const items = fila.querySelectorAll(':scope > li')
    expect(items).toHaveLength(2)
    expect(items[0]).toContainElement(screen.getByRole('button', { name: 'Agregar fotos', hidden: false }))
    expect(items[0]).toHaveClass('perfil-fototeca__item')
    expect(items[1]).toHaveClass('perfil-fototeca__item')
  })

  it('la cabecera propia ofrece "Nuevo álbum" y "Organizar" a la derecha del título, con el lápiz pegado a él', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    const organizar = await screen.findByRole('button', { name: 'Organizar' })
    const titulo = screen.getByRole('heading', { level: 2, name: 'Fototeca' })
    const bloqueTitulo = titulo.closest('.ui-seccion-cabecera__textos')
    expect(bloqueTitulo).toContainElement(screen.getByRole('button', { name: LAPIZ }))
    expect(bloqueTitulo).not.toContainElement(organizar)
    const acciones = organizar.closest('.ui-seccion-cabecera__acciones')
    expect(acciones).toContainElement(screen.getByRole('button', { name: 'Nuevo álbum' }))
    expect(titulo.closest('.ui-seccion-cabecera').lastElementChild).toBe(acciones)
  })

  it('sin lugar libre (200 fotos) no ofrece "Agregar fotos" y con 50 álbumes no ofrece "Nuevo álbum"', async () => {
    const cincuenta = Array.from({ length: 50 }, (_, i) => album(`a${i}`, { cantidad: 4 }))
    FototecaService.mia.mockResolvedValue(mia(cincuenta, { cantidad: 200 }))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await screen.findByRole('list', { name: 'Álbumes de fotos' })
    expect(screen.queryByRole('button', { name: 'Agregar fotos' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Nuevo álbum' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Organizar' })).toBeInTheDocument()
  })

  it('un álbum con la asistencia oculta avisa a la dueña', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p', { estado: 'OCULTO_POR_ASISTENCIA' })]))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    expect(await screen.findByText('Solo vos')).toBeInTheDocument()
  })

  it('"Agregar fotos" abre el paso del álbum; "Nuevo álbum" y "Organizar" abren sus hojas', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar fotos' }))
    expect(screen.getByRole('dialog', { name: 'Agregar fotos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '¿De qué salida son?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo álbum' }))
    expect(screen.getByRole('dialog', { name: 'Nuevo álbum' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Organizar' }))
    expect(screen.getByRole('dialog', { name: 'Organizar Fototeca' })).toBeInTheDocument()
  })

  it('el vacío propio es accionable y abre la subida', async () => {
    FototecaService.mia.mockResolvedValue(mia([]))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar fotos' }))
    expect(screen.getByRole('dialog', { name: 'Agregar fotos' })).toBeInTheDocument()
  })

  it('tocar un mazo abre directo sus fotos en el visor (sin la hoja de opciones)', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    FototecaService.albumPropio.mockResolvedValue({ ...album('p'), fotos: [foto('p-1', 'La previa'), foto('p-2')] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: 'Abrir álbum Álbum p, 2 fotos' }))
    expect(await screen.findByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(screen.getByText('1 de 2')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir la foto 1 de 2' })).toBeNull()
    expect(FototecaService.albumPropio).toHaveBeenCalledWith('p')
  })

  it('ajena: muestra los álbumes iniciales y completa la lista con la ruta autorizada; sin acciones del dueño', async () => {
    FototecaService.deUsuario.mockResolvedValue({ titulo: 'Fotos de Ana', albumes: [album('x'), album('y')] })
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', albumesIniciales: [album('x')], hayMas: true })
    expect(screen.getByRole('button', { name: 'Abrir álbum Álbum x, 2 fotos' })).toBeInTheDocument()
    await waitFor(() => expect(FototecaService.deUsuario).toHaveBeenCalledWith('u1'))
    expect(await screen.findByRole('button', { name: 'Abrir álbum Álbum y, 2 fotos' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar fotos' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Organizar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Nuevo álbum' })).toBeNull()
    expect(screen.queryByText('Solo vos')).toBeNull()
  })

  it('ajena sin hayMas no vuelve a pedir: usa los iniciales', () => {
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', albumesIniciales: [album('x')] })
    expect(screen.getByRole('button', { name: 'Abrir álbum Álbum x, 2 fotos' })).toBeInTheDocument()
    expect(FototecaService.deUsuario).not.toHaveBeenCalled()
  })

  it('ajena sin álbumes no dibuja la sección ni pide nada', () => {
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', albumesIniciales: [] })
    expect(screen.queryByRole('heading', { name: 'Fotos de Ana' })).toBeNull()
    expect(FototecaService.deUsuario).not.toHaveBeenCalled()
  })

  it('ajena que pierde el acceso (403 al completar la lista) deja de mostrar los álbumes', async () => {
    FototecaService.deUsuario.mockRejectedValue(Object.assign(new Error('no'), { status: 403 }))
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', albumesIniciales: [album('x')], hayMas: true })
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Abrir álbum/ })).toBeNull())
  })
})

describe('SeccionFototeca (entrada directa a un álbum o foto)', () => {
  const avisa = () => vi.fn()
  it('con albumInicial ("Ver fotos" desde Fui) abre directo las fotos de ese álbum', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    FototecaService.albumPropio.mockResolvedValue({ ...album('p'), fotos: [foto('p-1'), foto('p-2')] })
    renderSeccion({ propia: true, usuarioId: 'u1', albumInicial: 'p' })
    expect(await screen.findByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
  })

  it('con fotoInicial en la portada abre el álbum y el visor en esa foto y avisa una sola vez', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    FototecaService.albumPropio.mockResolvedValue({ ...album('p'), fotos: [foto('p-1'), foto('p-2')] })
    const onFotoInicialAbierta = avisa()
    renderSeccion({ propia: true, usuarioId: 'u1', fotoInicial: 'p-2', onFotoInicialAbierta })
    expect(await screen.findByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(screen.getByText('2 de 2')).toBeInTheDocument()
    await waitFor(() => expect(onFotoInicialAbierta).toHaveBeenCalledTimes(1))
  })

  it('con fotoInicial y comentarioInicial abre también los comentarios de esa foto', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    FototecaService.albumPropio.mockResolvedValue({ ...album('p'), fotos: [foto('p-1'), foto('p-2')] })
    renderSeccion({ propia: true, usuarioId: 'u1', fotoInicial: 'p-1', comentarioInicial: { resaltar: 'c1' } })
    expect(await screen.findByRole('dialog', { name: 'Comentarios' })).toBeInTheDocument()
    expect(InteraccionesFotoService.comentarios).toHaveBeenCalledWith('u1', 'p-1', expect.anything())
  })

  it('con una foto fuera de las primeras busca su álbum y la abre', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p'), album('q')]))
    FototecaService.albumDeFoto.mockResolvedValue({ albumId: 'q' })
    FototecaService.albumPropio.mockResolvedValue({ ...album('q'), fotos: [foto('q-1'), foto('q-2'), foto('lejos')] })
    renderSeccion({ propia: true, usuarioId: 'u1', fotoInicial: 'lejos' })
    expect(await screen.findByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(FototecaService.albumDeFoto).toHaveBeenCalledWith('u1', 'lejos')
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
  })

  it('con una foto que no existe no abre nada y avisa para limpiar el enlace', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    FototecaService.albumDeFoto.mockRejectedValue(Object.assign(new Error('no'), { status: 404 }))
    const onFotoInicialAbierta = avisa()
    renderSeccion({ propia: true, usuarioId: 'u1', fotoInicial: 'nada', onFotoInicialAbierta })
    await waitFor(() => expect(onFotoInicialAbierta).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('sin entrada no abre nada por su cuenta', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await screen.findByRole('list', { name: 'Álbumes de fotos' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('SeccionFototeca (borradores)', () => {
  const borrador = (id) => ({ id, estado: { v: 1, zoom: 1.5 }, ancho: 640, alto: 800, imagen: `/api/usuarios/me/fototeca/borradores/${id}/imagen?v=1`, miniatura: `/api/usuarios/me/fototeca/borradores/${id}/miniatura?v=1` })
  const conBorradores = async (lista = [borrador('b1'), borrador('b2')]) => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    BorradoresService.listar.mockResolvedValue({ borradores: lista, maximo: 20 })
    renderSeccion({ propia: true, usuarioId: 'u1' })
  }

  it('propia: muestra "Borradores (N)" en la cabecera junto a "Organizar" y ajena nunca consulta ni lo muestra', async () => {
    await conBorradores()
    const entrada = await screen.findByRole('button', { name: 'Borradores (2)' })
    expect(entrada.closest('.ui-seccion-cabecera__acciones')).toContainElement(screen.getByRole('button', { name: 'Organizar' }))
    expect(entrada).toHaveClass('ui-seccion-cabecera__accion')
    expect(BorradoresService.listar).toHaveBeenCalledTimes(1)
  })

  it('ajena: ni lo consulta ni lo dibuja', async () => {
    BorradoresService.listar.mockResolvedValue({ borradores: [borrador('b1')], maximo: 20 })
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', albumesIniciales: [album('x')] })
    expect(screen.queryByRole('button', { name: /^Borradores/ })).toBeNull()
    expect(BorradoresService.listar).not.toHaveBeenCalled()
  })

  it('propia sin borradores: la entrada esta oculta', async () => {
    FototecaService.mia.mockResolvedValue(mia([album('p')]))
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await screen.findByRole('button', { name: /^Abrir álbum/ })
    expect(screen.queryByRole('button', { name: /^Borradores/ })).toBeNull()
  })

  it('la entrada abre la hoja y tocar un borrador abre el editor con su estado', async () => {
    await conBorradores()
    await userEvent.click(await screen.findByRole('button', { name: 'Borradores (2)' }))
    expect(screen.getByRole('dialog', { name: 'Borradores' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Abrir borrador 2' }))
    expect(screen.getByRole('dialog', { name: 'Editor de prueba' })).toBeInTheDocument()
    expect(screen.getByTestId('fuente')).toHaveTextContent('/api/usuarios/me/fototeca/borradores/b2/imagen?v=1')
    expect(screen.getByTestId('borrador')).toHaveTextContent('b2')
    expect(screen.getByTestId('accion')).toHaveTextContent('Subir')
    expect(screen.getByTestId('saltar')).toHaveTextContent('false')
    expect(screen.queryByRole('dialog', { name: 'Borradores' })).toBeNull()
  })

  it('"Subir" desde un borrador pide el álbum, sube la foto final a ese álbum y borra el borrador', async () => {
    await conBorradores()
    FototecaService.subir.mockResolvedValue({ id: 'nueva' })
    BorradoresService.borrar.mockResolvedValue(undefined)
    await userEvent.click(await screen.findByRole('button', { name: 'Borradores (2)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Abrir borrador 1' }))
    BorradoresService.listar.mockResolvedValue({ borradores: [borrador('b2')], maximo: 20 })
    await userEvent.click(screen.getByRole('button', { name: 'guardar edicion' }))
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Agregar fotos' })).getByRole('button', { name: /Álbum p/ }))
    await waitFor(() => expect(FototecaService.subir).toHaveBeenCalledWith(expect.any(File), 'Otra', { albumId: 'p' }))
    await waitFor(() => expect(BorradoresService.borrar).toHaveBeenCalledWith('b1'))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editor de prueba' })).toBeNull())
    expect(await screen.findByRole('button', { name: 'Borradores (1)' })).toBeInTheDocument()
    expect(await screen.findByText('Listo, subiste tu foto.')).toBeInTheDocument()
  })

  it('si la subida falla el borrador se conserva y el editor sigue abierto', async () => {
    await conBorradores()
    FototecaService.subir.mockRejectedValue(Object.assign(new Error('El álbum ya tiene 30 fotos'), { status: 409 }))
    await userEvent.click(await screen.findByRole('button', { name: 'Borradores (2)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Abrir borrador 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'guardar edicion' }))
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Agregar fotos' })).getByRole('button', { name: /Álbum p/ }))
    await waitFor(() => expect(FototecaService.subir).toHaveBeenCalled())
    expect(BorradoresService.borrar).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Editor de prueba' })).toBeInTheDocument()
  })

  it('"Guardar borrador" actualiza el estado y la miniatura (sin reenviar la imagen) y cierra el editor', async () => {
    await conBorradores()
    BorradoresService.actualizar.mockResolvedValue({ id: 'b1' })
    await userEvent.click(await screen.findByRole('button', { name: 'Borradores (2)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Abrir borrador 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'guardar borrador' }))
    await waitFor(() => expect(BorradoresService.actualizar).toHaveBeenCalledWith('b1', { miniatura: expect.any(File), estado: { v: 1, zoom: 2 } }))
    expect(BorradoresService.actualizar.mock.calls[0][1].imagen).toBeUndefined()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editor de prueba' })).toBeNull())
    expect(await screen.findByText('Guardamos el borrador.')).toBeInTheDocument()
  })

  it('Eliminar desde el menu pide confirmacion y borra', async () => {
    await conBorradores()
    BorradoresService.borrar.mockResolvedValue(undefined)
    await userEvent.click(await screen.findByRole('button', { name: 'Borradores (2)' }))
    await userEvent.click(screen.getAllByRole('button', { name: 'Opciones del borrador' })[0])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    const confirmacion = await screen.findByRole('dialog', { name: '¿Eliminar este borrador?' })
    BorradoresService.listar.mockResolvedValue({ borradores: [borrador('b2')], maximo: 20 })
    await userEvent.click(within(confirmacion).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(BorradoresService.borrar).toHaveBeenCalledWith('b1'))
    expect(await screen.findByText('Borrador eliminado.')).toBeInTheDocument()
  })

  it('Eliminar y cancelar no borra nada', async () => {
    await conBorradores()
    await userEvent.click(await screen.findByRole('button', { name: 'Borradores (2)' }))
    await userEvent.click(screen.getAllByRole('button', { name: 'Opciones del borrador' })[0])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    const confirmacion = await screen.findByRole('dialog', { name: '¿Eliminar este borrador?' })
    await userEvent.click(within(confirmacion).getByRole('button', { name: 'Cancelar' }))
    expect(BorradoresService.borrar).not.toHaveBeenCalled()
  })

})

describe('SeccionFototeca (pista para renombrarla)', () => {
  beforeEach(() => window.localStorage.clear())

  it('propia con el título por defecto: muestra la pista', () => {
    renderSeccion({ propia: true, usuarioId: 'u1' })
    expect(screen.getByText(/¿Sabías que podés cambiarle el nombre a tu Fototeca\?/)).toBeInTheDocument()
  })

  it('un ejemplo la renombra con el PATCH existente y avisa con un Toast', async () => {
    const { onGuardar } = renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(screen.getByRole('button', { name: 'Llamarla «Recuerdos»' }))
    await waitFor(() => expect(onGuardar).toHaveBeenCalledWith('Recuerdos'))
    expect(await screen.findByText('Listo, ahora se llama «Recuerdos»')).toBeInTheDocument()
    // ya no tiene el nombre por defecto: la pista desaparece
    expect(screen.queryByText(/¿Sabías que podés/)).toBeNull()
  })

  it('tocar la sugerencia abre el cambio de nombre en el lugar y oculta la pista', async () => {
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(screen.getByRole('button', { name: 'Cambiarle el nombre' }))
    expect(screen.getByRole('textbox', { name: 'Nombre de la sección' })).toHaveFocus()
    expect(screen.queryByText(/¿Sabías que podés/)).toBeNull()
  })

  it('no se muestra con un título propio, ni a terceros, ni descartada', () => {
    const { unmount } = render(
      <MemoryRouter>
        <ToastProvider>
          <ConfirmarProvider>
            <SeccionFototeca titulo="Mis fotitos" onGuardar={vi.fn()} propia usuarioId="u1" />
          </ConfirmarProvider>
        </ToastProvider>
      </MemoryRouter>
    )
    expect(screen.queryByText(/¿Sabías que podés/)).toBeNull()
    unmount()
    renderSeccion({ propia: false, usuarioId: 'u9', albumesIniciales: [album('a')] })
    expect(screen.queryByText(/¿Sabías que podés/)).toBeNull()
  })

  it('descartada para esa persona no vuelve', async () => {
    const { unmount } = render(
      <MemoryRouter>
        <SeccionFototeca titulo="Fototeca" onGuardar={vi.fn()} propia usuarioId="u1" />
      </MemoryRouter>
    )
    await userEvent.click(screen.getByRole('button', { name: 'Descartar la sugerencia' }))
    unmount()
    renderSeccion({ propia: true, usuarioId: 'u1' })
    expect(screen.queryByText(/¿Sabías que podés/)).toBeNull()
  })

  it('si guardar falla, avisa y la pista sigue', async () => {
    const onGuardar = vi.fn().mockRejectedValue(Object.assign(new Error('boom'), { status: 400 }))
    renderSeccion({ propia: true, usuarioId: 'u1', onGuardar })
    await userEvent.click(screen.getByRole('button', { name: 'Llamarla «Noches»' }))
    expect(await screen.findByText('boom')).toBeInTheDocument()
    expect(screen.getByText(/¿Sabías que podés/)).toBeInTheDocument()
  })
})

