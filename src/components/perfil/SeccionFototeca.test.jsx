import { useState } from 'react'
import { beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: { mia: vi.fn(), deUsuario: vi.fn(), titularAlbum: vi.fn(), cambiarLeyenda: vi.fn(), reemplazarImagen: vi.fn(), borrar: vi.fn(), subir: vi.fn(), urlFoto: (f) => `/api${f.url.replace(/^\/api/, '')}` },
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
    expect(screen.getByText('Todavía no subiste fotos.')).toBeInTheDocument()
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

describe('SeccionFototeca (fotos)', () => {
  it('propia: carrusel de álbumes con la portada, "Agregar fotos" y "Organizar"', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 2, maximo: 30, fotos: [foto('a', 'La previa'), foto('b')] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    const fila = await screen.findByRole('list', { name: 'Álbumes de fotos' })
    const imagenes = within(fila).getAllByRole('img')
    expect(imagenes.map((i) => i.getAttribute('alt'))).toEqual(['La previa', 'Foto 2 de 2'])
    expect(imagenes[0]).toHaveAttribute('src', '/api/usuarios/u1/fototeca/fotos/a')
    expect(imagenes[0]).toHaveAttribute('loading', 'lazy')
    expect(screen.getByRole('button', { name: 'Agregar fotos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Organizar' })).toBeInTheDocument()
    expect(screen.queryByText('Todavía no subiste fotos.')).toBeNull()
  })

  it('propia: el lápiz queda pegado al título y "Organizar" al extremo derecho de la cabecera', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a')] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    const organizar = await screen.findByRole('button', { name: 'Organizar' })
    const titulo = screen.getByRole('heading', { level: 2, name: 'Fototeca' })
    const lapiz = screen.getByRole('button', { name: LAPIZ })
    const bloqueTitulo = titulo.closest('.ui-seccion-cabecera__textos')
    expect(bloqueTitulo).toContainElement(lapiz)
    expect(bloqueTitulo).not.toContainElement(organizar)
    const cabecera = titulo.closest('.ui-seccion-cabecera')
    expect(organizar.closest('.ui-seccion-cabecera__acciones')).not.toBeNull()
    expect(cabecera.lastElementChild).toContainElement(organizar)
    expect(cabecera.firstElementChild).toBe(bloqueTitulo)
  })

  it('propia: sin lugares libres no ofrece "Agregar fotos"', async () => {
    const treinta = Array.from({ length: 30 }, (_, i) => foto(`f${i}`))
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 30, maximo: 30, fotos: treinta })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await screen.findByRole('list', { name: 'Álbumes de fotos' })
    expect(screen.queryByRole('button', { name: 'Agregar fotos' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Organizar' })).toBeInTheDocument()
  })

  it('al abrir un álbum el visor muestra solo sus fotos, desde la portada', async () => {
    const doce = Array.from({ length: 12 }, (_, i) => foto(`f${i}`))
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 12, maximo: 30, fotos: doce, titulosAlbumes: [null, 'Cierre'] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: 'Abrir álbum Cierre, 2 fotos' }))
    expect(screen.getByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(screen.getByText('1 de 2')).toBeInTheDocument()
    expect(screen.getByText('Cierre', { selector: '.perfil-visor__titulo' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Fotos' })).toBeNull()
  })

  it('"Agregar fotos" abre la hoja de subida y "Organizar" la de organización', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a')] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar fotos' }))
    expect(screen.getByRole('dialog', { name: 'Agregar fotos' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Organizar' }))
    expect(screen.getByRole('dialog', { name: 'Organizar fotos' })).toBeInTheDocument()
  })

  it('el vacío propio es accionable y abre la subida', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 0, maximo: 30, fotos: [] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar fotos' }))
    expect(screen.getByRole('dialog', { name: 'Agregar fotos' })).toBeInTheDocument()
  })

  it('ajena: muestra las fotos iniciales y completa la lista con la ruta autorizada; no ofrece subir ni organizar', async () => {
    FototecaService.deUsuario.mockResolvedValue({ contenido: [foto('a'), foto('b'), foto('c')], totalElementos: 3 })
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', fotosIniciales: [foto('a')], hayMas: true })
    expect(screen.getByRole('heading', { level: 2, name: 'Fotos de Ana' })).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(1)
    await waitFor(() => expect(screen.getAllByRole('img')).toHaveLength(3))
    expect(FototecaService.deUsuario).toHaveBeenCalledWith('u1', { size: 30 })
    expect(screen.queryByRole('button', { name: 'Agregar fotos' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Organizar' })).toBeNull()
    expect(screen.queryByRole('button', { name: LAPIZ })).toBeNull()
    expect(screen.queryByText('Todavía no subiste fotos.')).toBeNull()
  })

  it('ajena sin hayMas no vuelve a pedir: usa las iniciales', () => {
    renderSeccion({ propia: false, usuarioId: 'u1', fotosIniciales: [foto('a'), foto('b')], hayMas: false })
    expect(screen.getAllByRole('img')).toHaveLength(2)
    expect(FototecaService.deUsuario).not.toHaveBeenCalled()
  })

  it('ajena sin fotos no dibuja la sección ni pide fotos', () => {
    const { container } = render(
      <MemoryRouter>
        <SeccionFototeca titulo="Fototeca" propia={false} usuarioId="u1" fotosIniciales={[]} hayMas={false} />
      </MemoryRouter>
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('ajena que pierde el acceso (403 al completar la lista) deja de mostrar las fotos', async () => {
    FototecaService.deUsuario.mockRejectedValue(Object.assign(new Error('no'), { status: 403 }))
    renderSeccion({ propia: false, usuarioId: 'u1', fotosIniciales: [foto('a')], hayMas: true })
    await waitFor(() => expect(screen.queryAllByRole('img')).toHaveLength(0))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('SeccionFototeca (álbumes)', () => {
  it('propia: 12 fotos son dos álbumes con sus títulos; el vacío muestra "Álbum 1" atenuado', async () => {
    const doce = Array.from({ length: 12 }, (_, i) => foto(`f${i}`))
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 12, maximo: 30, fotos: doce, titulosAlbumes: [null, 'Verano'] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    expect(await screen.findByRole('button', { name: 'Abrir álbum Álbum 1, 10 fotos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir álbum Verano, 2 fotos' })).toBeInTheDocument()
    expect(screen.getByText('Álbum 1', { selector: 'p' })).toHaveClass('perfil-album__titulo--vacio')
  })

  it('propia: titular un álbum llama al servidor con su índice y recarga', async () => {
    const doce = Array.from({ length: 12 }, (_, i) => foto(`f${i}`))
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 12, maximo: 30, fotos: doce, titulosAlbumes: [null, null] })
    FototecaService.titularAlbum.mockResolvedValue({ titulosAlbumes: [null, 'Verano'] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await screen.findByRole('button', { name: 'Abrir álbum Álbum 2, 2 fotos' })
    await userEvent.click(screen.getAllByRole('button', { name: 'Cambiar el título del álbum' })[1])
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 12, maximo: 30, fotos: doce, titulosAlbumes: [null, 'Verano'] })
    await userEvent.type(screen.getByRole('textbox', { name: 'Título del álbum' }), 'Verano{Enter}')
    await waitFor(() => expect(FototecaService.titularAlbum).toHaveBeenCalledWith(1, 'Verano'))
    expect(await screen.findByRole('button', { name: 'Abrir álbum Verano, 2 fotos' })).toBeInTheDocument()
  })

  it('ajena: usa los títulos de la sección, sin lápiz ni placeholder', () => {
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', fotosIniciales: [foto('a')], titulosAlbumes: ['Cumple'] })
    expect(screen.getByRole('button', { name: 'Abrir álbum Cumple, 1 foto' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cambiar el título del álbum' })).toBeNull()
  })
})

describe('SeccionFototeca (autor en el visor)', () => {
  it('pasa al dueño al visor: chip con su nombre y @usuario', async () => {
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', fotosIniciales: [foto('a')], duenio: { nombre: 'Ana Pérez', username: 'ana', foto: null, verificado: true } })
    await userEvent.click(screen.getByRole('button', { name: /^Abrir álbum/ }))
    expect(screen.getByRole('link', { name: /Ana Pérez/ })).toHaveAttribute('href', '/perfil/ana')
  })
})

describe('SeccionFototeca (descripción en el visor)', () => {
  it('propia: edita la descripción en el visor, llama al servidor y recarga; ajena la lee sin editar', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a', 'Vieja')], titulosAlbumes: [null] })
    FototecaService.cambiarLeyenda.mockResolvedValue({})
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: /^Abrir álbum/ }))
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a', 'Nueva')], titulosAlbumes: [null] })
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar la descripción de la foto' }))
    const campo = screen.getByRole('textbox', { name: 'Descripción de la foto' })
    await userEvent.clear(campo)
    await userEvent.type(campo, 'Nueva{Enter}')
    await waitFor(() => expect(FototecaService.cambiarLeyenda).toHaveBeenCalledWith('a', 'Nueva'))
    expect(await screen.findByText('Nueva', { selector: 'p' })).toBeInTheDocument()
  })

  it('ajena: el visor muestra la descripción sin lápiz', async () => {
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', fotosIniciales: [foto('a', 'Playa')] })
    await userEvent.click(screen.getByRole('button', { name: /^Abrir álbum/ }))
    expect(screen.getByText('Playa', { selector: 'p' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cambiar la descripción de la foto' })).toBeNull()
  })
})

describe('SeccionFototeca (menu "•••" y editor en el visor)', () => {
  const abrirVisorPropio = async (fotos = [foto('a', 'Vieja')]) => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: fotos.length, maximo: 30, fotos, titulosAlbumes: [null] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: /^Abrir álbum/ }))
  }
  const elegirDelMenu = async (nombre) => {
    await userEvent.click(screen.getByRole('button', { name: 'Más opciones de la foto' }))
    await userEvent.click(screen.getByRole('menuitem', { name: nombre }))
  }

  it('ajena: el visor no ofrece el menu', async () => {
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', fotosIniciales: [foto('a', 'Playa')] })
    await userEvent.click(screen.getByRole('button', { name: /^Abrir álbum/ }))
    expect(screen.queryByRole('button', { name: 'Más opciones de la foto' })).toBeNull()
  })

  it('Editar foto abre el editor con la imagen actual, la descripcion y "Guardar cambios" (sin saltar)', async () => {
    await abrirVisorPropio()
    await elegirDelMenu('Editar foto')
    expect(screen.getByRole('dialog', { name: 'Editor de prueba' })).toBeInTheDocument()
    expect(screen.getByTestId('fuente')).toHaveTextContent('/api/usuarios/u1/fototeca/fotos/a')
    expect(screen.getByTestId('accion')).toHaveTextContent('Guardar cambios')
    expect(screen.getByTestId('leyenda-inicial')).toHaveTextContent('Vieja')
    expect(screen.getByTestId('saltar')).toHaveTextContent('false')
    // el visor se retira mientras se edita
    expect(screen.queryByRole('dialog', { name: 'Fotos' })).toBeNull()
  })

  it('guardar reemplaza la imagen, actualiza la descripcion si cambio, recarga y vuelve al visor', async () => {
    await abrirVisorPropio()
    FototecaService.reemplazarImagen.mockResolvedValue({ id: 'a' })
    FototecaService.cambiarLeyenda.mockResolvedValue({})
    await elegirDelMenu('Editar foto')
    await userEvent.click(screen.getByRole('button', { name: 'guardar edicion' }))
    await waitFor(() => expect(FototecaService.reemplazarImagen).toHaveBeenCalledWith('a', expect.any(File)))
    expect(FototecaService.cambiarLeyenda).toHaveBeenCalledWith('a', 'Otra')
    expect(await screen.findByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Editor de prueba' })).toBeNull()
    expect(FototecaService.mia).toHaveBeenCalledTimes(2)
    expect(await screen.findByText('Listo, actualizamos tu foto.')).toBeInTheDocument()
  })

  it('si la descripcion no cambio solo reemplaza la imagen', async () => {
    await abrirVisorPropio()
    FototecaService.reemplazarImagen.mockResolvedValue({ id: 'a' })
    await elegirDelMenu('Editar foto')
    await userEvent.click(screen.getByRole('button', { name: 'guardar sin cambiar leyenda' }))
    await waitFor(() => expect(FototecaService.reemplazarImagen).toHaveBeenCalled())
    expect(FototecaService.cambiarLeyenda).not.toHaveBeenCalled()
  })

  it('si el servidor rechaza, el editor sigue abierto (el propio editor muestra el motivo)', async () => {
    await abrirVisorPropio()
    FototecaService.reemplazarImagen.mockRejectedValue(Object.assign(new Error('x'), { status: 429 }))
    await elegirDelMenu('Editar foto')
    await userEvent.click(screen.getByRole('button', { name: 'guardar edicion' }))
    await waitFor(() => expect(FototecaService.reemplazarImagen).toHaveBeenCalled())
    expect(screen.getByRole('dialog', { name: 'Editor de prueba' })).toBeInTheDocument()
    expect(FototecaService.mia).toHaveBeenCalledTimes(1)
  })

  it('cerrar el editor sin guardar vuelve al visor en la misma foto sin llamar al servidor', async () => {
    await abrirVisorPropio([foto('a', 'Vieja'), foto('b', 'Otra foto')])
    await userEvent.keyboard('{ArrowRight}')
    await elegirDelMenu('Editar foto')
    expect(screen.getByTestId('fuente')).toHaveTextContent('/fotos/b')
    await userEvent.click(screen.getByRole('button', { name: 'cerrar editor' }))
    expect(await screen.findByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(screen.getByText('2 de 2')).toBeInTheDocument()
    expect(FototecaService.reemplazarImagen).not.toHaveBeenCalled()
  })

  it('Eliminar pide confirmacion, borra, recarga y cierra el visor si era la ultima foto', async () => {
    await abrirVisorPropio()
    FototecaService.borrar.mockResolvedValue(undefined)
    await elegirDelMenu('Eliminar')
    const confirmacion = await screen.findByRole('dialog', { name: '¿Eliminar esta foto?' })
    expect(within(confirmacion).getByText('¿Eliminar esta foto?')).toBeInTheDocument()
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 0, maximo: 30, fotos: [], titulosAlbumes: [] })
    await userEvent.click(within(confirmacion).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(FototecaService.borrar).toHaveBeenCalledWith('a'))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Fotos' })).toBeNull())
  })

  it('Eliminar y cancelar la confirmacion no borra nada', async () => {
    await abrirVisorPropio()
    await elegirDelMenu('Eliminar')
    const confirmacion = await screen.findByRole('dialog', { name: '¿Eliminar esta foto?' })
    await userEvent.click(within(confirmacion).getByRole('button', { name: 'Cancelar' }))
    expect(FototecaService.borrar).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
  })

  it('al borrar una de varias el visor sigue con las que quedan', async () => {
    await abrirVisorPropio([foto('a'), foto('b')])
    await userEvent.keyboard('{ArrowRight}')
    FototecaService.borrar.mockResolvedValue(undefined)
    await elegirDelMenu('Eliminar')
    const confirmacion = await screen.findByRole('dialog', { name: '¿Eliminar esta foto?' })
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a')], titulosAlbumes: [null] })
    await userEvent.click(within(confirmacion).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(FototecaService.borrar).toHaveBeenCalledWith('b'))
    expect(await screen.findByText('1 de 1')).toBeInTheDocument()
  })
})

describe('SeccionFototeca (borradores)', () => {
  const borrador = (id) => ({ id, estado: { v: 1, zoom: 1.5 }, ancho: 640, alto: 800, imagen: `/api/usuarios/me/fototeca/borradores/${id}/imagen?v=1`, miniatura: `/api/usuarios/me/fototeca/borradores/${id}/miniatura?v=1` })
  const conBorradores = async (lista = [borrador('b1'), borrador('b2')]) => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a')], titulosAlbumes: [null] })
    BorradoresService.listar.mockResolvedValue({ borradores: lista, maximo: 20 })
    renderSeccion({ propia: true, usuarioId: 'u1' })
  }

  it('propia: muestra "Borradores (N)" y ajena nunca consulta ni lo muestra', async () => {
    await conBorradores()
    expect(await screen.findByRole('button', { name: 'Borradores (2)' })).toBeInTheDocument()
    expect(BorradoresService.listar).toHaveBeenCalledTimes(1)
  })

  it('ajena: ni lo consulta ni lo dibuja', async () => {
    BorradoresService.listar.mockResolvedValue({ borradores: [borrador('b1')], maximo: 20 })
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotos de Ana', fotosIniciales: [foto('a')] })
    expect(screen.queryByRole('button', { name: /^Borradores/ })).toBeNull()
    expect(BorradoresService.listar).not.toHaveBeenCalled()
  })

  it('propia sin borradores: la entrada esta oculta', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a')], titulosAlbumes: [null] })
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

  it('"Subir" desde un borrador sube la foto final y borra el borrador', async () => {
    await conBorradores()
    FototecaService.subir.mockResolvedValue({ id: 'nueva' })
    BorradoresService.borrar.mockResolvedValue(undefined)
    await userEvent.click(await screen.findByRole('button', { name: 'Borradores (2)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Abrir borrador 1' }))
    BorradoresService.listar.mockResolvedValue({ borradores: [borrador('b2')], maximo: 20 })
    await userEvent.click(screen.getByRole('button', { name: 'guardar edicion' }))
    await waitFor(() => expect(FototecaService.subir).toHaveBeenCalledWith(expect.any(File), 'Otra'))
    await waitFor(() => expect(BorradoresService.borrar).toHaveBeenCalledWith('b1'))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editor de prueba' })).toBeNull())
    expect(await screen.findByRole('button', { name: 'Borradores (1)' })).toBeInTheDocument()
    expect(await screen.findByText('Listo, subiste tu foto.')).toBeInTheDocument()
  })

  it('si la subida falla el borrador se conserva y el editor sigue abierto', async () => {
    await conBorradores()
    FototecaService.subir.mockRejectedValue(Object.assign(new Error('Llegaste al máximo de 30 fotos'), { status: 409 }))
    await userEvent.click(await screen.findByRole('button', { name: 'Borradores (2)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Abrir borrador 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'guardar edicion' }))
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

  it('ajena: el visor muestra el titulo del album, o el de la seccion si el album no tiene (nunca vacio)', async () => {
    const { unmount } = render(
      <MemoryRouter>
        <ToastProvider>
          <ConfirmarProvider>
            <SeccionFototeca titulo="Fotopoto" onGuardar={vi.fn()} propia={false} usuarioId="u1" fotosIniciales={[foto('a')]} titulosAlbumes={['Cumple']} duenio={{ nombre: 'Ana', username: 'ana', foto: null, verificado: false }} />
          </ConfirmarProvider>
        </ToastProvider>
      </MemoryRouter>
    )
    await userEvent.click(screen.getByRole('button', { name: /^Abrir álbum/ }))
    expect(document.querySelector('.perfil-visor__titulo')).toHaveTextContent('Cumple')
    expect(document.querySelector('.perfil-visor__duenio')).toHaveTextContent('de @ana')
    unmount()
    renderSeccion({ propia: false, usuarioId: 'u1', titulo: 'Fotopoto', fotosIniciales: [foto('a')], titulosAlbumes: [null], duenio: { nombre: 'Ana', username: 'ana', foto: null, verificado: false } })
    await userEvent.click(screen.getByRole('button', { name: /^Abrir álbum/ }))
    expect(document.querySelector('.perfil-visor__titulo')).toHaveTextContent('Fotopoto')
  })
})

describe('SeccionFototeca (me gusta, comentarios y enlace desde una notificación)', () => {
  const doce = Array.from({ length: 12 }, (_, i) => foto(`f${i + 1}`))

  it('el visor sabe de quién son las fotos: pide las interacciones al dueño', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a')] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await userEvent.click(await screen.findByRole('button', { name: /^Abrir álbum/ }))
    await waitFor(() => expect(InteraccionesFotoService.interacciones).toHaveBeenCalledWith('u1', 'a', expect.anything()))
    expect(await screen.findByRole('button', { name: 'Comentarios' })).toBeInTheDocument()
  })

  it('en el perfil de otra persona también (con su id)', async () => {
    renderSeccion({ propia: false, usuarioId: 'u9', titulo: 'Fotopoto', fotosIniciales: [foto('a')], titulosAlbumes: [null], duenio: { nombre: 'Ana', username: 'ana', foto: null, verificado: false } })
    await userEvent.click(screen.getByRole('button', { name: /^Abrir álbum/ }))
    await waitFor(() => expect(InteraccionesFotoService.interacciones).toHaveBeenCalledWith('u9', 'a', expect.anything()))
  })

  it('con fotoInicial abre el visor en esa foto (álbum y posición) y avisa una sola vez', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 12, maximo: 30, fotos: doce })
    const onFotoInicialAbierta = vi.fn()
    renderSeccion({ propia: true, usuarioId: 'u1', fotoInicial: 'f12', onFotoInicialAbierta })
    expect(await screen.findByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(document.querySelector('.perfil-visor__contador')).toHaveTextContent('2 de 2')
    expect(onFotoInicialAbierta).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog', { name: 'Fotos' })).toBeNull()
    expect(onFotoInicialAbierta).toHaveBeenCalledTimes(1)
  })

  it('con una foto que no existe no abre nada (y avisa para limpiar el enlace)', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 2, maximo: 30, fotos: [foto('a'), foto('b')] })
    const onFotoInicialAbierta = vi.fn()
    renderSeccion({ propia: true, usuarioId: 'u1', fotoInicial: 'inexistente', onFotoInicialAbierta })
    await screen.findByRole('button', { name: /^Abrir álbum/ })
    await waitFor(() => expect(onFotoInicialAbierta).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('dialog', { name: 'Fotos' })).toBeNull()
  })

  it('sin fotoInicial no abre el visor por su cuenta', async () => {
    FototecaService.mia.mockResolvedValue({ titulo: 'Fototeca', cantidad: 1, maximo: 30, fotos: [foto('a')] })
    renderSeccion({ propia: true, usuarioId: 'u1' })
    await screen.findByRole('button', { name: /^Abrir álbum/ })
    expect(screen.queryByRole('dialog', { name: 'Fotos' })).toBeNull()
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
    renderSeccion({ propia: false, usuarioId: 'u9', fotosIniciales: [foto('a')], titulosAlbumes: [null] })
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
