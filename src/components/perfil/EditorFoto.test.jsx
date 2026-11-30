import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../utils/imagenFototeca', () => ({
  abrirImagen: vi.fn(),
  exportarFoto: vi.fn(),
}))

import { abrirImagen, exportarFoto } from '../../utils/imagenFototeca'
import { estadoInicial } from '../../utils/edicionFoto'
import EditorFoto from './EditorFoto'

const bitmap = { width: 4000, height: 3000, close: vi.fn() }
const archivoExportado = new File(['x'], 'salida.webp', { type: 'image/webp' })

function dibujar(props = {}) {
  const onConfirmar = vi.fn().mockResolvedValue(undefined)
  const onCerrar = vi.fn()
  render(
    <EditorFoto
      fuente={new File(['a'], 'paisaje.jpg', { type: 'image/jpeg' })}
      nombre="paisaje.jpg"
      accion="Subir"
      onConfirmar={onConfirmar}
      onCerrar={onCerrar}
      {...props}
    />
  )
  return { onConfirmar, onCerrar }
}

const marcoDe = () => screen.findByRole('group', { name: /marco de recorte/i })
const listo = marcoDe
const barra = () => screen.getByRole('toolbar', { name: 'Herramientas de edición' })

beforeEach(() => {
  vi.clearAllMocks()
  abrirImagen.mockResolvedValue(bitmap)
  exportarFoto.mockResolvedValue(archivoExportado)
})

describe('EditorFoto (estructura)', () => {
  it('es un dialogo modal con marco 4:5, barra de herramientas y un unico boton primario', async () => {
    dibujar()
    expect(screen.getByText('Abriendo la foto…')).toBeInTheDocument()
    await listo()
    expect(abrirImagen).toHaveBeenCalledTimes(1)
    const dialogo = screen.getByRole('dialog', { name: 'Editar foto' })
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    expect(document.querySelectorAll('.ui-boton--primario')).toHaveLength(1)
    // sin presets de proporcion: el marco es siempre 4:5
    expect(screen.queryByText(/16:9|1:1|Libre/)).toBeNull()
    expect(screen.getByRole('heading', { name: 'Recorte 4:5' })).toBeInTheDocument()
  })

  it('la barra es un toolbar con todas sus herramientas etiquetadas', async () => {
    dibujar()
    await listo()
    const nombres = within(barra()).getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(nombres).toEqual(['Mover', 'Recortar', 'Girar', 'Espejar', 'Ajustes', 'Filtros', 'Deshacer', 'Rehacer'])
    expect(screen.getByRole('button', { name: 'Mover' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('elegir una herramienta marca la tarjeta activa (en movil solo se ve esa)', async () => {
    dibujar()
    await listo()
    const tarjeta = (nombre) => screen.getByRole('heading', { name: nombre }).closest('section')
    expect(tarjeta('Recorte 4:5')).toHaveAttribute('data-activa', 'true')
    expect(tarjeta('Ajustes')).toHaveAttribute('data-activa', 'false')
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    expect(tarjeta('Ajustes')).toHaveAttribute('data-activa', 'true')
    expect(tarjeta('Recorte 4:5')).toHaveAttribute('data-activa', 'false')
    expect(screen.getByRole('button', { name: 'Ajustes' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }))
    expect(tarjeta('Filtros')).toHaveAttribute('data-activa', 'true')
  })

  it('las flechas recorren la barra (un solo tab stop) y Home/End saltan a los extremos', async () => {
    dibujar()
    await listo()
    const mover = screen.getByRole('button', { name: 'Mover' })
    expect(mover).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('button', { name: 'Recortar' })).toHaveAttribute('tabindex', '-1')
    mover.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Recortar' })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    // Deshacer y Rehacer estan deshabilitados: se saltan, el ciclo cae en Filtros
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('button', { name: 'Mover' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveFocus()
  })

  it('muestra el resultado (vista previa 4:5) y miniaturas de cada filtro', async () => {
    dibujar()
    await listo()
    expect(screen.getByRole('img', { name: 'Así queda' })).toBeInTheDocument()
    for (const nombre of ['Original', 'Noche', 'Cálido', 'B&N', 'Neón']) {
      expect(screen.getByRole('button', { name: nombre }).querySelector('canvas')).not.toBeNull()
    }
  })
})

describe('EditorFoto (abrir)', () => {
  it('con una URL descarga la imagen con la sesion', async () => {
    const blob = new Blob(['i'], { type: 'image/webp' })
    const pedir = vi.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(blob) })
    vi.stubGlobal('fetch', pedir)
    dibujar({ fuente: '/api/usuarios/u1/fototeca/fotos/f1?v=1' })
    await listo()
    expect(pedir).toHaveBeenCalledWith('/api/usuarios/u1/fototeca/fotos/f1?v=1', { credentials: 'include' })
    expect(abrirImagen).toHaveBeenCalledWith(blob)
    vi.unstubAllGlobals()
  })

  it('si no se puede abrir muestra el error y no ofrece subir', async () => {
    abrirImagen.mockRejectedValue(new Error('no'))
    dibujar()
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos abrir esta foto. Probá con otra.')
    expect(screen.queryByRole('button', { name: 'Subir' })).toBeNull()
  })

  it('libera el bitmap al cerrar', async () => {
    const { unmount } = render(
      <EditorFoto fuente={new File(['a'], 'a.jpg')} nombre="a.jpg" accion="Subir" onConfirmar={vi.fn()} onCerrar={vi.fn()} />
    )
    await listo()
    unmount()
    expect(bitmap.close).toHaveBeenCalled()
  })
})

describe('EditorFoto (edicion y exportacion)', () => {
  it('subir exporta con el estado actual y entrega archivo y descripcion recortada', async () => {
    const { onConfirmar } = dibujar()
    await listo()
    await userEvent.type(screen.getByLabelText('Descripción (opcional)'), '  Atardecer  ')
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(onConfirmar).toHaveBeenCalledWith({ archivo: archivoExportado, leyenda: 'Atardecer' }))
    expect(exportarFoto).toHaveBeenCalledWith(bitmap, estadoInicial(), 'paisaje.jpg')
  })

  it('girar y espejar cambian lo que se exporta; Restablecer lo deja como al abrir', async () => {
    dibujar()
    await listo()
    await userEvent.click(screen.getByRole('button', { name: 'Girar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Espejar' }))
    expect(screen.getByRole('button', { name: 'Espejar' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
    expect(exportarFoto.mock.calls[0][1]).toMatchObject({ giro: 90, espejo: true })

    exportarFoto.mockClear()
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Girar a la izquierda' }))
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
    expect(exportarFoto.mock.calls[0][1]).toMatchObject({ giro: 270, espejo: false })
  })

  it('Restablecer esta deshabilitado sin cambios', async () => {
    dibujar()
    await listo()
    expect(screen.getByRole('button', { name: 'Restablecer' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Espejar' }))
    expect(screen.getByRole('button', { name: 'Restablecer' })).toBeEnabled()
  })

  it('deshacer y rehacer recorren los cambios', async () => {
    dibujar()
    await listo()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Rehacer' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Girar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Espejar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.getByRole('button', { name: 'Espejar' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Rehacer' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.getByRole('button', { name: 'Restablecer' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Rehacer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Rehacer' }))
    expect(screen.getByRole('button', { name: 'Espejar' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
    expect(exportarFoto.mock.calls[0][1]).toMatchObject({ giro: 90, espejo: true })
  })

  it('los movimientos seguidos de un control cuentan como un solo paso para deshacer', async () => {
    dibujar()
    await listo()
    const brillo = screen.getByRole('slider', { name: 'Brillo' })
    for (const v of ['5', '10', '20']) fireEvent.change(brillo, { target: { value: v } })
    expect(brillo).toHaveValue('20')
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.getByRole('slider', { name: 'Brillo' })).toHaveValue('0')
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
  })

  it('los ajustes y los filtros viajan en el estado exportado', async () => {
    dibujar()
    await listo()
    fireEvent.change(screen.getByRole('slider', { name: 'Brillo' }), { target: { value: '20' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Contraste' }), { target: { value: '-10' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Saturación' }), { target: { value: '35' } })
    expect(screen.getByRole('slider', { name: 'Brillo' }).closest('label')).toHaveTextContent('+20')
    await userEvent.click(screen.getByRole('button', { name: 'Neón' }))
    expect(screen.getByRole('button', { name: 'Neón' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Original' })).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
    expect(exportarFoto.mock.calls[0][1]).toMatchObject({ brillo: 20, contraste: -10, saturacion: 35, filtro: 'neon' })
  })

  it('los ajustes van de -50 a +50', async () => {
    dibujar()
    await listo()
    const brillo = screen.getByRole('slider', { name: 'Brillo' })
    expect(brillo).toHaveAttribute('min', '-50')
    expect(brillo).toHaveAttribute('max', '50')
  })
})

describe('EditorFoto (marco de recorte)', () => {
  it('se mueve con las flechas y se acerca con + y -', async () => {
    dibujar()
    await listo()
    const marco = await marcoDe()
    marco.focus()
    // sin zoom el marco ocupa todo el alto, centrado: x = 20 %
    expect(marco.style.left).toBe('20%')
    await userEvent.keyboard('{ArrowRight}')
    expect(parseFloat(marco.style.left)).toBeGreaterThan(20)
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(parseFloat(marco.style.left)).toBeLessThan(20)
    const anchoAntes = parseFloat(marco.style.width)
    await userEvent.keyboard('+')
    expect(parseFloat(marco.style.width)).toBeLessThan(anchoAntes)
    await userEvent.keyboard('-')
    expect(parseFloat(marco.style.width)).toBeCloseTo(anchoAntes, 5)
  })

  it('el zoom por control deslizante achica el marco y llega al exportado', async () => {
    dibujar()
    await listo()
    const marco = await marcoDe()
    const antes = parseFloat(marco.style.width)
    fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), { target: { value: '2' } })
    expect(parseFloat(marco.style.width)).toBeCloseTo(antes / 2, 5)
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
    expect(exportarFoto.mock.calls[0][1].zoom).toBe(2)
  })

  it('arrastrar el marco con puntero lo mueve', async () => {
    dibujar()
    await listo()
    const marco = await marcoDe()
    marco.parentElement.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0 })
    marco.setPointerCapture = vi.fn()
    fireEvent.pointerDown(marco, { pointerId: 1, clientX: 200, clientY: 150 })
    fireEvent.pointerMove(marco, { pointerId: 1, clientX: 240, clientY: 150 })
    fireEvent.pointerUp(marco, { pointerId: 1 })
    expect(parseFloat(marco.style.left)).toBeCloseTo(30, 5)
  })

  it('tiene cuatro asas blancas en las esquinas; arrastrar una hacia adentro acerca (mas zoom)', async () => {
    dibujar()
    await listo()
    const marco = await marcoDe()
    const asas = marco.querySelectorAll('.editor-foto__asa')
    expect(asas).toHaveLength(4)
    marco.parentElement.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0 })
    const antes = parseFloat(marco.style.width)
    const se = marco.querySelector('[data-esquina="se"]')
    se.setPointerCapture = vi.fn()
    fireEvent.pointerDown(se, { pointerId: 2, clientX: 360, clientY: 300 })
    fireEvent.pointerMove(se, { pointerId: 2, clientX: 300, clientY: 300 })
    fireEvent.pointerUp(se, { pointerId: 2 })
    expect(parseFloat(marco.style.width)).toBeLessThan(antes)
    // mover una esquina no arrastra el marco entero
    expect(se.setPointerCapture).toHaveBeenCalled()
  })
})

describe('EditorFoto (acciones)', () => {
  it('Saltar edicion solo aparece si se permite y exporta el recorte centrado sin ajustes', async () => {
    const { onConfirmar } = dibujar({ permitirSaltar: true })
    await listo()
    await userEvent.click(screen.getByRole('button', { name: 'Girar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Saltar edición' }))
    await waitFor(() => expect(onConfirmar).toHaveBeenCalled())
    expect(exportarFoto).toHaveBeenCalledWith(bitmap, estadoInicial(), 'paisaje.jpg')
  })

  it('sin permitirSaltar no hay Saltar edicion', async () => {
    dibujar()
    await listo()
    expect(screen.queryByRole('button', { name: 'Saltar edición' })).toBeNull()
  })

  it('el texto del boton primario y el titulo vienen de las props', async () => {
    dibujar({ accion: 'Guardar cambios', titulo: 'Editar foto 2 de 3' })
    await listo()
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Editar foto 2 de 3' })).toBeInTheDocument()
  })

  it('si falla la exportacion o el guardado muestra el motivo y sigue abierto', async () => {
    exportarFoto.mockRejectedValueOnce(new Error('canvas'))
    const { onConfirmar, onCerrar } = dibujar()
    await listo()
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos preparar la foto. Probá de nuevo.')
    expect(onConfirmar).not.toHaveBeenCalled()
    onConfirmar.mockRejectedValueOnce(new Error('red'))
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(onConfirmar).toHaveBeenCalled())
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('el boton de cerrar y Escape cancelan sin exportar', async () => {
    const { onCerrar } = dibujar()
    await listo()
    await userEvent.click(screen.getByRole('button', { name: /cerrar editar foto/i }))
    expect(onCerrar).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalledTimes(2)
    expect(exportarFoto).not.toHaveBeenCalled()
  })

  it('la descripcion parte de la actual y admite hasta 140', async () => {
    dibujar({ leyendaInicial: 'La de antes' })
    await listo()
    const campo = screen.getByLabelText('Descripción (opcional)')
    expect(campo).toHaveValue('La de antes')
    expect(campo).toHaveAttribute('maxlength', '140')
  })
})

describe('EditorFoto (lote)', () => {
  const lote = [
    { id: 'a', nombre: 'uno.jpg', archivo: new File(['1'], 'uno.jpg') },
    { id: 'b', nombre: 'dos.jpg', archivo: new File(['2'], 'dos.jpg') },
    { id: 'c', nombre: 'tres.jpg', archivo: new File(['3'], 'tres.jpg') },
  ]

  it('sin lote no hay panel de fotos', async () => {
    dibujar()
    await listo()
    expect(screen.queryByLabelText('Fotos para subir')).toBeNull()
  })

  it('lista las fotos de la tanda marcando la actual, las listas y las pendientes', async () => {
    dibujar({ lote, indiceLote: 1 })
    await listo()
    const panel = screen.getByLabelText('Fotos para subir')
    const items = within(panel).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveAttribute('aria-label', 'Foto 1: uno.jpg (lista)')
    expect(items[1]).toHaveAttribute('aria-label', 'Foto 2: dos.jpg (editando)')
    expect(items[1]).toHaveAttribute('aria-current', 'true')
    expect(items[2]).toHaveAttribute('aria-label', 'Foto 3: tres.jpg (pendiente)')
    expect(items[0].querySelector('svg')).not.toBeNull()
  })

  it('Agregar foto entrega los archivos elegidos', async () => {
    const onAgregar = vi.fn()
    dibujar({ lote, onAgregar })
    await listo()
    expect(screen.getByRole('button', { name: 'Agregar foto' })).toBeInTheDocument()
    const nuevo = new File(['n'], 'nueva.png', { type: 'image/png' })
    const entrada = document.querySelector('input[type="file"]')
    await userEvent.upload(entrada, nuevo)
    expect(onAgregar).toHaveBeenCalledWith([nuevo])
  })

  it('sin onAgregar no se ofrece agregar', async () => {
    dibujar({ lote })
    await listo()
    expect(screen.queryByRole('button', { name: 'Agregar foto' })).toBeNull()
  })
})
