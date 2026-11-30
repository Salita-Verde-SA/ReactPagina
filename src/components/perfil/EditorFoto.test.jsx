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

/** Boton de la barra de herramientas (los grupos plegables tienen cabeceras con nombres iguales). */
const barraBtn = (nombre) => within(screen.getByRole('toolbar')).getByRole('button', { name: nombre })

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
    expect(nombres).toEqual(['Mover', 'Girar', 'Espejar', 'Ajustes', 'Curvas', 'Filtros', 'Texto', 'Stickers', 'Marco', 'Comparar con el original', 'Deshacer', 'Rehacer'])
    expect(screen.getByRole('button', { name: 'Mover' })).toHaveAttribute('aria-pressed', 'true')
    expect(barraBtn('Filtros')).toHaveAttribute('aria-pressed', 'false')
  })

  it('elegir una herramienta marca la tarjeta activa (en movil solo se ve esa)', async () => {
    dibujar()
    await listo()
    const tarjeta = (nombre) => screen.getByRole('heading', { name: nombre }).closest('section')
    expect(tarjeta('Recorte 4:5')).toHaveAttribute('data-activa', 'true')
    expect(tarjeta('Luz')).toHaveAttribute('data-activa', 'false')
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    expect(tarjeta('Luz')).toHaveAttribute('data-activa', 'true')
    expect(tarjeta('Recorte 4:5')).toHaveAttribute('data-activa', 'false')
    expect(screen.getByRole('button', { name: 'Ajustes' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(barraBtn('Curvas'))
    expect(tarjeta('Curvas')).toHaveAttribute('data-activa', 'true')
    await userEvent.click(barraBtn('Filtros'))
    expect(tarjeta('Filtros')).toHaveAttribute('data-activa', 'true')
    // Ajustes activa las tres tarjetas de ajuste a la vez
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    for (const nombre of ['Luz', 'Color', 'Detalle']) expect(tarjeta(nombre)).toHaveAttribute('data-activa', 'true')
  })

  it('las flechas recorren la barra (un solo tab stop) y Home/End saltan a los extremos', async () => {
    dibujar()
    await listo()
    const mover = screen.getByRole('button', { name: 'Mover' })
    expect(mover).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('button', { name: 'Girar' })).toHaveAttribute('tabindex', '-1')
    mover.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Girar' })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    // Deshacer y Rehacer estan deshabilitados: se saltan, el ciclo cae en Comparar
    expect(screen.getByRole('button', { name: 'Comparar con el original' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('button', { name: 'Mover' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('button', { name: 'Comparar con el original' })).toHaveFocus()
  })

  it('muestra el resultado (vista previa 4:5) y una miniatura cuadrada y chica por filtro, sin rotulo visible', async () => {
    dibujar()
    await listo()
    expect(screen.getByRole('img', { name: 'Así queda' })).toBeInTheDocument()
    const nombres = ['Original', 'Noche', 'Cálido', 'Frío', 'B&N', 'Neón', 'Mate', 'Vívido', 'Cine', 'Vintage', 'Dramático']
    for (const nombre of nombres) {
      const filtro = screen.getByRole('button', { name: nombre })
      expect(filtro.querySelector('canvas'), nombre).not.toBeNull()
      // el nombre va como tooltip (title y data-nombre) y para lectores; no como texto debajo
      expect(filtro, nombre).toHaveAttribute('title', nombre)
      expect(filtro, nombre).toHaveAttribute('data-nombre', nombre)
      expect(filtro.textContent, nombre).toBe('')
    }
    expect(document.querySelectorAll('.editor-foto__filtro')).toHaveLength(nombres.length)
  })

  it('el filtro activo se marca con aria-pressed (anillo verde por CSS)', async () => {
    dibujar()
    await listo()
    expect(screen.getByRole('button', { name: 'Original' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Cine' }))
    expect(screen.getByRole('button', { name: 'Cine' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Original' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('reparte las tarjetas: izquierda = filtros y recorte; derecha = luz, color, detalle y curvas', async () => {
    dibujar()
    await listo()
    const izq = document.querySelector('.editor-foto__izq')
    const der = document.querySelector('.editor-foto__panel')
    const tarjeta = (nombre) => screen.getByRole('heading', { name: nombre }).closest('section')
    for (const nombre of ['Filtros', 'Recorte 4:5']) expect(izq).toContainElement(tarjeta(nombre))
    for (const nombre of ['Luz', 'Color', 'Detalle', 'Curvas']) expect(der).toContainElement(tarjeta(nombre))
    expect(der).toContainElement(screen.getByRole('img', { name: 'Así queda' }))
    expect(der).toContainElement(screen.getByRole('button', { name: 'Subir' }))
  })

  it('el lote queda arriba a la izquierda, antes de las tarjetas', async () => {
    dibujar({ lote: [{ id: 'a', nombre: 'a.jpg', archivo: new File(['1'], 'a.jpg') }] })
    await listo()
    const izq = document.querySelector('.editor-foto__izq')
    expect(izq.firstElementChild).toBe(screen.getByLabelText('Fotos para subir'))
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
    const brillo = screen.getByRole('slider', { name: 'Exposición' })
    for (const v of ['5', '10', '20']) fireEvent.change(brillo, { target: { value: v } })
    expect(brillo).toHaveValue('20')
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.getByRole('slider', { name: 'Exposición' })).toHaveValue('0')
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
  })

  it('los ajustes y los filtros viajan en el estado exportado', async () => {
    dibujar()
    await listo()
    fireEvent.change(screen.getByRole('slider', { name: 'Exposición' }), { target: { value: '20' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Contraste' }), { target: { value: '-10' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Saturación' }), { target: { value: '35' } })
    expect(screen.getByRole('slider', { name: 'Exposición' }).closest('label')).toHaveTextContent('+20')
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
    const brillo = screen.getByRole('slider', { name: 'Exposición' })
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

  it('la descripcion es una pildora de un solo campo: sin caja de Campo, placeholder y contador pasado 120', async () => {
    dibujar({ leyendaInicial: 'a'.repeat(120) })
    await listo()
    const campo = screen.getByLabelText('Descripción (opcional)')
    expect(campo).toHaveAttribute('placeholder', 'Agregá una descripción')
    expect(campo).not.toHaveClass('ui-campo')
    expect(campo.closest('.ui-pildora-campo')).not.toBeNull()
    expect(screen.queryByText('120/140')).toBeNull()
    await userEvent.type(campo, 'b')
    expect(screen.getByText('121/140')).toBeInTheDocument()
  })

  it('Enter en la descripcion no agrega saltos de linea', async () => {
    dibujar({ leyendaInicial: 'Hola' })
    await listo()
    const campo = screen.getByLabelText('Descripción (opcional)')
    await userEvent.type(campo, '{Enter}mundo')
    expect(campo).toHaveValue('Holamundo')
  })

  it('la descripcion parte de la actual y admite hasta 140', async () => {
    dibujar({ leyendaInicial: 'La de antes' })
    await listo()
    const campo = screen.getByLabelText('Descripción (opcional)')
    expect(campo).toHaveValue('La de antes')
    expect(campo).toHaveAttribute('maxlength', '140')
  })
})

describe('EditorFoto (ajustes profesionales)', () => {
  const RANGOS = {
    Zoom: [1, 4],
    Enderezar: [-15, 15],
    Exposición: [-50, 50],
    Contraste: [-50, 50],
    Luces: [-100, 100],
    Sombras: [-100, 100],
    Temperatura: [-100, 100],
    Tinte: [-100, 100],
    Saturación: [-50, 50],
    Vibrancia: [-100, 100],
    Nitidez: [0, 100],
    Viñeta: [0, 100],
    Grano: [0, 100],
  }
  const poner = (nombre, valor) => fireEvent.change(screen.getByRole('slider', { name: nombre }), { target: { value: String(valor) } })

  it('hay un control por cada ajuste, con su rango y el valor visible a la derecha', async () => {
    dibujar()
    await listo()
    for (const [nombre, [minimo, maximo]] of Object.entries(RANGOS)) {
      const control = screen.getByRole('slider', { name: nombre })
      expect(control, nombre).toHaveAttribute('min', String(minimo))
      expect(control, nombre).toHaveAttribute('max', String(maximo))
      expect(control.closest('label').querySelector('output'), nombre).not.toBeNull()
    }
    poner('Temperatura', 30)
    expect(screen.getByRole('slider', { name: 'Temperatura' }).closest('label')).toHaveTextContent('+30')
    poner('Enderezar', -4.5)
    expect(screen.getByRole('slider', { name: 'Enderezar' }).closest('label')).toHaveTextContent('-4.5°')
  })

  it('los ajustes nuevos viajan en el estado exportado', async () => {
    dibujar()
    await listo()
    poner('Luces', -20)
    poner('Sombras', 40)
    poner('Temperatura', 15)
    poner('Tinte', -5)
    poner('Vibrancia', 60)
    poner('Nitidez', 25)
    poner('Viñeta', 35)
    poner('Grano', 10)
    poner('Enderezar', 3)
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
    expect(exportarFoto.mock.calls[0][1]).toMatchObject({ luces: -20, sombras: 40, temperatura: 15, tinte: -5, vibrancia: 60, nitidez: 25, vineta: 35, grano: 10, angulo: 3 })
  })

  it('doble clic en un control lo devuelve a su valor neutro (el zoom, a 1)', async () => {
    dibujar()
    await listo()
    const temperatura = screen.getByRole('slider', { name: 'Temperatura' })
    poner('Temperatura', 70)
    fireEvent.doubleClick(temperatura)
    expect(temperatura).toHaveValue('0')
    const zoom = screen.getByRole('slider', { name: 'Zoom' })
    poner('Zoom', 3)
    fireEvent.doubleClick(zoom)
    expect(zoom).toHaveValue('1')
  })

  it('Suprimir sobre un control tambien lo restablece', async () => {
    dibujar()
    await listo()
    const grano = screen.getByRole('slider', { name: 'Grano' })
    poner('Grano', 40)
    grano.focus()
    await userEvent.keyboard('{Delete}')
    expect(grano).toHaveValue('0')
  })

  it('cada seccion tiene su propio Restablecer y solo toca sus controles', async () => {
    dibujar()
    await listo()
    poner('Luces', 30)
    poner('Temperatura', 30)
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer luz' }))
    expect(screen.getByRole('slider', { name: 'Luces' })).toHaveValue('0')
    expect(screen.getByRole('slider', { name: 'Temperatura' })).toHaveValue('30')
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer color' }))
    expect(screen.getByRole('slider', { name: 'Temperatura' })).toHaveValue('0')
  })

  it('Restablecer recorte vuelve zoom y angulo a su valor inicial', async () => {
    dibujar()
    await listo()
    poner('Zoom', 2)
    poner('Enderezar', 8)
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer recorte 4:5' }))
    expect(screen.getByRole('slider', { name: 'Zoom' })).toHaveValue('1')
    expect(screen.getByRole('slider', { name: 'Enderezar' })).toHaveValue('0')
  })

  it('enderezar achica el marco para que siga dentro de la imagen', async () => {
    dibujar()
    await listo()
    const marco = await marcoDe()
    const antes = parseFloat(marco.style.width)
    poner('Enderezar', 10)
    expect(parseFloat(marco.style.width)).toBeLessThan(antes)
  })

  it('muestra la medida final de la foto sobre el marco', async () => {
    dibujar()
    await listo()
    expect(screen.getByText('1080 × 1350 px')).toBeInTheDocument()
  })

  it('varios movimientos seguidos de un ajuste se deshacen de una sola vez', async () => {
    dibujar()
    await listo()
    for (const v of [10, 30, 55]) poner('Viñeta', v)
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.getByRole('slider', { name: 'Viñeta' })).toHaveValue('0')
  })
})

describe('EditorFoto (controles deslizantes)', () => {
  const poner = (nombre, valor) => fireEvent.change(screen.getByRole('slider', { name: nombre }), { target: { value: String(valor) } })
  const tramo = (nombre) => {
    const el = screen.getByRole('slider', { name: nombre })
    return [el.style.getPropertyValue('--desde'), el.style.getPropertyValue('--hasta')]
  }

  it('un control bipolar pinta desde el centro hasta el valor', async () => {
    dibujar()
    await listo()
    expect(tramo('Exposición')).toEqual(['50%', '50%'])
    poner('Exposición', 25)
    expect(tramo('Exposición')).toEqual(['50%', '75%'])
    poner('Exposición', -25)
    expect(tramo('Exposición')).toEqual(['25%', '50%'])
    poner('Temperatura', 50)
    expect(tramo('Temperatura')).toEqual(['50%', '75%'])
  })

  it('los de 0 a max y el zoom pintan desde el inicio', async () => {
    dibujar()
    await listo()
    poner('Grano', 40)
    expect(tramo('Grano')).toEqual(['0%', '40%'])
    poner('Zoom', 2.5)
    expect(tramo('Zoom')).toEqual(['0%', '50%'])
    poner('Enderezar', 7.5)
    expect(tramo('Enderezar')).toEqual(['50%', '75%'])
  })

  it('siguen siendo sliders nativos: nombre, valor, teclado y reset', async () => {
    dibujar()
    await listo()
    const brillo = screen.getByRole('slider', { name: 'Exposición' })
    // nativo: el teclado (flechas) y arrastrar toda la pista los resuelve el navegador
    expect(brillo.tagName).toBe('INPUT')
    expect(brillo).toHaveAttribute('type', 'range')
    expect(brillo).toHaveAttribute('step', '1')
    fireEvent.change(brillo, { target: { value: '2' } })
    expect(brillo.closest('label').querySelector('output')).toHaveTextContent('+2')
    fireEvent.doubleClick(brillo)
    expect(brillo).toHaveValue('0')
    expect(tramo('Exposición')).toEqual(['50%', '50%'])
  })
})

describe('EditorFoto (curvas)', () => {
  const punto = (nombre) => screen.getByRole('slider', { name: `Curva: ${nombre}` })

  it('tiene tres puntos accesibles (sombras, medios y luces) de -50 a +50', async () => {
    dibujar()
    await listo()
    for (const nombre of ['sombras', 'medios', 'luces']) {
      expect(punto(nombre)).toHaveAttribute('aria-valuemin', '-50')
      expect(punto(nombre)).toHaveAttribute('aria-valuemax', '50')
      expect(punto(nombre)).toHaveAttribute('aria-valuenow', '0')
      expect(punto(nombre)).toHaveAttribute('tabindex', '0')
    }
  })

  it('las flechas arriba y abajo mueven el punto (Mayus de a 5) y llegan al exportado', async () => {
    dibujar()
    await listo()
    punto('medios').focus()
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(punto('medios')).toHaveAttribute('aria-valuenow', '2')
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    expect(punto('medios')).toHaveAttribute('aria-valuenow', '7')
    await userEvent.keyboard('{ArrowDown}')
    expect(punto('medios')).toHaveAttribute('aria-valuenow', '6')
    punto('luces').focus()
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
    expect(exportarFoto.mock.calls[0][1]).toMatchObject({ curvaMedios: 6, curvaLuces: -1, curvaSombras: 0 })
  })

  it('no pasa de los extremos y Suprimir o doble clic restablecen el punto', async () => {
    dibujar()
    await listo()
    punto('sombras').focus()
    await userEvent.keyboard('{End}')
    expect(punto('sombras')).toHaveAttribute('aria-valuenow', '50')
    await userEvent.keyboard('{ArrowUp}')
    expect(punto('sombras')).toHaveAttribute('aria-valuenow', '50')
    await userEvent.keyboard('{Delete}')
    expect(punto('sombras')).toHaveAttribute('aria-valuenow', '0')
    fireEvent.keyDown(punto('luces'), { key: 'Home' })
    expect(punto('luces')).toHaveAttribute('aria-valuenow', '-50')
    fireEvent.doubleClick(punto('luces'))
    expect(punto('luces')).toHaveAttribute('aria-valuenow', '0')
  })

  it('arrastrar el punto verticalmente cambia su valor', async () => {
    dibujar()
    await listo()
    const p = punto('medios')
    p.closest('svg').getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200, x: 0, y: 0 })
    p.setPointerCapture = vi.fn()
    fireEvent.pointerDown(p, { pointerId: 3, clientX: 100, clientY: 100 })
    // x = 0,5: sin curva el punto esta a la mitad; subir hasta y = 60 (70 % de alto) = +20
    fireEvent.pointerMove(p, { pointerId: 3, clientX: 100, clientY: 60 })
    fireEvent.pointerUp(p, { pointerId: 3 })
    expect(p).toHaveAttribute('aria-valuenow', '20')
  })

  it('Restablecer curvas deja los tres puntos en 0', async () => {
    dibujar()
    await listo()
    punto('medios').focus()
    await userEvent.keyboard('{ArrowUp}')
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer curvas' }))
    expect(punto('medios')).toHaveAttribute('aria-valuenow', '0')
  })
})

describe('EditorFoto (comparar)', () => {
  const boton = () => screen.getByRole('button', { name: 'Comparar con el original' })

  it('mantener presionado muestra el original y soltar vuelve a la edicion', async () => {
    dibujar()
    await listo()
    expect(boton()).toHaveAttribute('aria-pressed', 'false')
    fireEvent.pointerDown(boton())
    expect(boton()).toHaveAttribute('aria-pressed', 'true')
    fireEvent.pointerUp(boton())
    expect(boton()).toHaveAttribute('aria-pressed', 'false')
  })

  it('tambien con teclado (Espacio mantenido) y al salir del boton', async () => {
    dibujar()
    await listo()
    boton().focus()
    fireEvent.keyDown(boton(), { key: ' ' })
    expect(boton()).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyUp(boton(), { key: ' ' })
    expect(boton()).toHaveAttribute('aria-pressed', 'false')
    fireEvent.pointerDown(boton())
    fireEvent.pointerLeave(boton())
    expect(boton()).toHaveAttribute('aria-pressed', 'false')
  })

  it('comparar no agrega pasos al historial', async () => {
    dibujar()
    await listo()
    fireEvent.pointerDown(boton())
    fireEvent.pointerUp(boton())
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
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
