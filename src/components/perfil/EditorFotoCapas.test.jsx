import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../hooks/useEscritorio', () => ({ useEscritorio: vi.fn(() => false) }))
vi.mock('../../utils/imagenFototeca', () => ({
  abrirImagen: vi.fn(),
  exportarFoto: vi.fn(),
}))

import { useEscritorio } from '../../hooks/useEscritorio'
import { abrirImagen, exportarFoto } from '../../utils/imagenFototeca'
import { registrarPaquete } from '../../utils/stickersFoto'
import EditorFoto from './EditorFoto'

/** Boton de la barra de herramientas (los grupos plegables tienen cabeceras con nombres iguales). */
const barraBtn = (nombre) => within(screen.getByRole('toolbar')).getByRole('button', { name: nombre })

const bitmap = { width: 4000, height: 3000, close: vi.fn() }
const archivoExportado = new File(['x'], 'salida.webp', { type: 'image/webp' })

function dibujar(props = {}) {
  const onConfirmar = vi.fn().mockResolvedValue(undefined)
  render(<EditorFoto fuente={new File(['a'], 'paisaje.jpg', { type: 'image/jpeg' })} nombre="paisaje.jpg" accion="Subir" onConfirmar={onConfirmar} onCerrar={vi.fn()} {...props} />)
  return { onConfirmar }
}

const marco = () => screen.findByRole('group', { name: /marco de recorte/i })
const herramienta = (nombre) => userEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: nombre }))
const nombresBarra = () => within(screen.getByRole('toolbar')).getAllByRole('button').map((b) => b.getAttribute('aria-label'))

/** Toca el marco en la fraccion (fx, fy) con un marco de 400x500 que empieza en (100, 100). */
async function tocar(fx, fy) {
  const m = await marco()
  m.getBoundingClientRect = () => ({ left: 100, top: 100, width: 400, height: 500, right: 500, bottom: 600, x: 100, y: 100 })
  m.setPointerCapture = vi.fn()
  fireEvent.pointerDown(m, { pointerId: 1, clientX: 100 + fx * 400, clientY: 100 + fy * 500 })
  fireEvent.pointerUp(m, { pointerId: 1 })
  return m
}

async function subirYObtener() {
  await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
  await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
  return exportarFoto.mock.calls.at(-1)[1]
}

beforeEach(() => {
  vi.clearAllMocks()
  useEscritorio.mockReturnValue(false)
  abrirImagen.mockResolvedValue(bitmap)
  exportarFoto.mockResolvedValue(archivoExportado)
})

describe('EditorFoto (barra de herramientas)', () => {
  it('en movil mezcla ajustes y herramientas creativas, todas etiquetadas', async () => {
    dibujar()
    await marco()
    expect(nombresBarra()).toEqual(['Mover', 'Girar', 'Espejar', 'Ajustes', 'Curvas', 'Filtros', 'Texto', 'Stickers', 'Marco', 'Comparar con el original', 'Deshacer', 'Rehacer'])
  })

  it('en escritorio no repite los ajustes de los paneles: solo mover, creativas, comparar y deshacer/rehacer', async () => {
    useEscritorio.mockReturnValue(true)
    dibujar()
    await marco()
    expect(nombresBarra()).toEqual(['Mover', 'Texto', 'Stickers', 'Marco', 'Comparar con el original', 'Deshacer', 'Rehacer'])
    expect(screen.getByRole('toolbar')).toHaveAttribute('aria-label', 'Herramientas de edición')
  })

  it('las herramientas de modo marcan aria-pressed y Comparar mantiene presionado', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    expect(barraBtn('Texto')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Mover' })).toHaveAttribute('aria-pressed', 'false')
    const comparar = screen.getByRole('button', { name: 'Comparar con el original' })
    fireEvent.pointerDown(comparar)
    expect(comparar).toHaveAttribute('aria-pressed', 'true')
    fireEvent.pointerUp(comparar)
    expect(comparar).toHaveAttribute('aria-pressed', 'false')
  })

  it('las tarjetas creativas solo aparecen con su herramienta', async () => {
    dibujar()
    await marco()
    const tarjeta = (nombre) => screen.getByRole('heading', { name: nombre }).closest('section')
    expect(tarjeta('Texto')).toHaveAttribute('data-activa', 'false')
    expect(tarjeta('Texto')).toHaveAttribute('data-creativa', 'true')
    await herramienta('Texto')
    expect(tarjeta('Texto')).toHaveAttribute('data-activa', 'true')
    await herramienta('Stickers')
    expect(tarjeta('Stickers')).toHaveAttribute('data-activa', 'true')
    expect(tarjeta('Texto')).toHaveAttribute('data-activa', 'false')
    await herramienta('Marco')
    expect(tarjeta('Marco')).toHaveAttribute('data-activa', 'true')
  })
})

describe('EditorFoto (capas de texto)', () => {
  it('el texto de la capa es una pildora (sin caja de Campo), admite saltos y respeta el tope', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await tocar(0.25, 0.4)
    const campo = screen.getByLabelText('Texto de la capa')
    expect(campo).not.toHaveClass('ui-campo')
    expect(campo.closest('.ui-pildora-campo')).not.toBeNull()
    expect(campo).toHaveAttribute('maxlength', '120')
    await userEvent.type(campo, '{Enter}x')
    expect(campo.value).toContain(String.fromCharCode(10))
  })

  it('con la herramienta Texto, tocar la foto agrega una capa en ese punto y deja editar su texto', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await tocar(0.25, 0.4)
    expect(screen.getByRole('button', { name: 'Capa 1: Tu texto' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Texto de la capa')).toHaveValue('Tu texto')
    fireEvent.change(screen.getByLabelText('Texto de la capa'), { target: { value: 'Verano 2026' } })
    expect(screen.getByRole('button', { name: 'Capa 1: Verano 2026' })).toBeInTheDocument()
    const estado = await subirYObtener()
    expect(estado.capas).toHaveLength(1)
    expect(estado.capas[0]).toMatchObject({ texto: 'Verano 2026', tipo: 'texto' })
    expect(estado.capas[0].x).toBeCloseTo(0.25, 6)
    expect(estado.capas[0].y).toBeCloseTo(0.4, 6)
  })

  it('sin la herramienta Texto, tocar la foto no agrega nada', async () => {
    dibujar()
    await marco()
    await tocar(0.5, 0.5)
    expect(screen.queryByRole('button', { name: /^Capa 1/ })).toBeNull()
  })

  it('hay varias capas, se elige desde la lista y se elimina la elegida', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await tocar(0.2, 0.2)
    await tocar(0.8, 0.8)
    const lista = screen.getByRole('list', { name: 'Capas' })
    expect(within(lista).getAllByRole('button', { name: /^Capa \d/ })).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Capa 1: Tu texto' }))
    expect(screen.getByRole('button', { name: 'Capa 1: Tu texto' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar capa' }))
    expect(within(screen.getByRole('list', { name: 'Capas' })).getAllByRole('button', { name: /^Capa \d/ })).toHaveLength(1)
  })

  it('"Agregar texto" suma una capa al centro', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    const estado = await subirYObtener()
    expect(estado.capas[0]).toMatchObject({ x: 0.5, y: 0.5 })
  })

  it('las opciones cambian fuente, grosor, color, alineacion, tamano, espaciado, opacidad, fondo y sombra', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    fireEvent.change(screen.getByLabelText('Fuente'), { target: { value: 'serif' } })
    fireEvent.change(screen.getByLabelText('Grosor'), { target: { value: '900' } })
    fireEvent.change(screen.getByLabelText('Alineación'), { target: { value: 'izq' } })
    await userEvent.click(screen.getByRole('button', { name: 'Color amarillo' }))
    fireEvent.change(screen.getByRole('slider', { name: 'Tamaño' }), { target: { value: '15' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Espaciado' }), { target: { value: '12' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Opacidad' }), { target: { value: '70' } })
    await userEvent.click(screen.getByRole('switch', { name: 'Fondo' }))
    fireEvent.change(screen.getByRole('slider', { name: 'Opacidad del fondo' }), { target: { value: '40' } })
    await userEvent.click(screen.getByRole('switch', { name: 'Sombra' }))
    const capa = (await subirYObtener()).capas[0]
    expect(capa).toMatchObject({ fuente: 'serif', peso: 900, alineacion: 'izq', color: '#ffd23f', espaciado: 12, sombra: false })
    expect(capa.tam).toBeCloseTo(0.15, 6)
    expect(capa.opacidad).toBeCloseTo(0.7, 6)
    expect(capa.fondo).toMatchObject({ activo: true })
    expect(capa.fondo.opacidad).toBeCloseTo(0.4, 6)
  })

  it('ofrece solo fuentes locales o genericas, con nombre legible', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    const opciones = within(screen.getByLabelText('Fuente')).getAllByRole('option').map((o) => o.textContent)
    expect(opciones).toEqual(expect.arrayContaining(['Figtree', 'Unbounded', 'Serif clásica', 'Máquina de escribir', 'Manuscrita']))
  })

  it('el color personalizado acepta cualquier valor', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    fireEvent.input(screen.getByLabelText('Color personalizado'), { target: { value: '#123456' } })
    expect((await subirYObtener()).capas[0].color).toBe('#123456')
  })

  it('agregar y editar capas se deshace paso a paso y Restablecer las quita', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.queryByRole('button', { name: /^Capa 1/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Rehacer' }))
    expect(screen.getByRole('button', { name: /^Capa 1/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer' }))
    expect(screen.queryByRole('button', { name: /^Capa 1/ })).toBeNull()
  })

  it('la caja de la capa seleccionada se opera con el teclado: mover, tamano, giro y quitar', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    const caja = screen.getByRole('group', { name: /Capa seleccionada: Tu texto/ })
    caja.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}')
    await userEvent.keyboard('+')
    await userEvent.keyboard(']')
    const antes = (await subirYObtener()).capas[0]
    expect(antes.x).toBeCloseTo(0.52, 6)
    expect(antes.y).toBeCloseTo(0.51, 6)
    expect(antes.tam).toBeGreaterThan(0.08)
    expect(antes.rotacion).toBe(5)
    screen.getByRole('group', { name: /Capa seleccionada/ }).focus()
    await userEvent.keyboard('{Delete}')
    expect(screen.queryByRole('group', { name: /Capa seleccionada/ })).toBeNull()
  })

  it('arrastrar la caja mueve la capa en fracciones del marco', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    const m = await marco()
    m.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 500, right: 400, bottom: 500, x: 0, y: 0 })
    const caja = screen.getByRole('group', { name: /Capa seleccionada/ })
    caja.setPointerCapture = vi.fn()
    fireEvent.pointerDown(caja, { pointerId: 4, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 4, clientX: 240, clientY: 200 })
    fireEvent.pointerUp(caja, { pointerId: 4 })
    const capa = (await subirYObtener()).capas[0]
    expect(capa.x).toBeCloseTo(0.6, 6)
    expect(capa.y).toBeCloseTo(0.4, 6)
  })

  it('la esquina cambia tamano y giro segun la distancia y el angulo al centro', async () => {
    dibujar()
    await marco()
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    const m = await marco()
    m.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 500, right: 400, bottom: 500, x: 0, y: 0 })
    const asa = screen.getByRole('button', { name: 'Cambiar tamaño y giro' })
    asa.setPointerCapture = vi.fn()
    // centro (200, 250); agarra a (300, 250) y lo lleva a (200, 350): misma distancia 100, giro +90 grados
    fireEvent.pointerDown(asa, { pointerId: 5, clientX: 300, clientY: 250 })
    fireEvent.pointerMove(asa, { pointerId: 5, clientX: 200, clientY: 350 })
    fireEvent.pointerUp(asa, { pointerId: 5 })
    let capa = (await subirYObtener()).capas[0]
    expect(capa.rotacion).toBeCloseTo(90, 4)
    expect(capa.tam).toBeCloseTo(0.08, 6)
    // al doble de distancia, el doble de tamano
    fireEvent.pointerDown(asa, { pointerId: 6, clientX: 300, clientY: 250 })
    fireEvent.pointerMove(asa, { pointerId: 6, clientX: 500, clientY: 250 })
    fireEvent.pointerUp(asa, { pointerId: 6 })
    exportarFoto.mockClear()
    capa = (await subirYObtener()).capas[0]
    expect(capa.tam).toBeGreaterThan(0.08)
  })
})

describe('EditorFoto (orden de las capas)', () => {
  async function conTres() {
    dibujar()
    await marco()
    await herramienta('Texto')
    for (const texto of ['Uno', 'Dos', 'Tres']) {
      await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
      fireEvent.change(screen.getByLabelText('Texto de la capa'), { target: { value: texto } })
    }
  }
  const nombres = () => within(screen.getByRole('list', { name: 'Capas' })).getAllByRole('button', { name: /^Capa \d/ }).map((b) => b.getAttribute('aria-label'))

  it('cada capa tiene un asa para reordenar', async () => {
    await conTres()
    expect(screen.getByRole('button', { name: 'Reordenar capa 1: Uno' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Reordenar capa/ })).toHaveLength(3)
  })

  it('mover una capa con el teclado cambia el orden de la lista y el de apilado exportado', async () => {
    await conTres()
    expect(nombres()).toEqual(['Capa 1: Uno', 'Capa 2: Dos', 'Capa 3: Tres'])
    const asa = screen.getByRole('button', { name: 'Reordenar capa 1: Uno' })
    asa.focus()
    await userEvent.keyboard(' {ArrowDown}{ArrowDown} ')
    expect(nombres()).toEqual(['Capa 1: Dos', 'Capa 2: Tres', 'Capa 3: Uno'])
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
    expect(exportarFoto.mock.calls.at(-1)[1].capas.map((c) => c.texto)).toEqual(['Dos', 'Tres', 'Uno'])
  })

  it('reordenar se puede deshacer de una sola vez', async () => {
    await conTres()
    screen.getByRole('button', { name: 'Reordenar capa 3: Tres' }).focus()
    await userEvent.keyboard(' {ArrowUp}{ArrowUp} ')
    expect(nombres()).toEqual(['Capa 1: Tres', 'Capa 2: Uno', 'Capa 3: Dos'])
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(nombres()).toEqual(['Capa 1: Uno', 'Capa 2: Dos', 'Capa 3: Tres'])
  })

  it('arrastrar el asa con el puntero tambien reordena', async () => {
    await conTres()
    within(screen.getByRole('list', { name: 'Capas' })).getAllByRole('listitem').forEach((li, i) => {
      li.getBoundingClientRect = () => ({ top: i * 44, bottom: i * 44 + 44, height: 44, left: 0, right: 200, width: 200, x: 0, y: i * 44 })
    })
    const asa = screen.getByRole('button', { name: 'Reordenar capa 3: Tres' })
    asa.setPointerCapture = vi.fn()
    fireEvent.pointerDown(asa, { pointerId: 9, pointerType: 'touch', clientX: 5, clientY: 110 })
    fireEvent.pointerMove(asa, { pointerId: 9, pointerType: 'touch', clientX: 5, clientY: 10 })
    fireEvent.pointerUp(asa, { pointerId: 9, pointerType: 'touch' })
    expect(nombres()).toEqual(['Capa 1: Tres', 'Capa 2: Uno', 'Capa 3: Dos'])
  })
})

describe('EditorFoto (stickers y marco)', () => {
  it('un sticker se agrega como capa {tipo, paquete, stickerId} y se puede escalar como cualquiera', async () => {
    dibujar()
    await marco()
    await herramienta('Stickers')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar 🔥' }))
    const estado = await subirYObtener()
    expect(estado.capas[0]).toMatchObject({ tipo: 'sticker', paquete: 'emojis', stickerId: '🔥' })
    expect(estado.capas[0].tam).toBeGreaterThan(0.1)
  })

  it('la primera pestaña es "Emojis" con los mas populares', async () => {
    dibujar()
    await marco()
    await herramienta('Stickers')
    const pestana = screen.getByRole('tab', { name: 'Emojis' })
    expect(pestana).toHaveAttribute('aria-selected', 'true')
    const botones = within(screen.getByRole('tabpanel', { name: 'Emojis' })).getAllByRole('button')
    expect(botones.length).toBeGreaterThanOrEqual(30)
    expect(screen.getByRole('button', { name: 'Agregar 😂' })).toBeInTheDocument()
  })

  it('los usados quedan en "Recientes" (el ultimo primero) y siguen agregando', async () => {
    window.localStorage.clear()
    dibujar()
    await marco()
    await herramienta('Stickers')
    expect(screen.queryByRole('group', { name: 'Recientes' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Agregar 🔥' }))
    await userEvent.click(screen.getByRole('button', { name: 'Agregar 🎉' }))
    const recientes = screen.getByRole('group', { name: 'Recientes' })
    expect(within(recientes).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Agregar 🎉 (reciente)', 'Agregar 🔥 (reciente)'])
    await userEvent.click(screen.getByRole('button', { name: 'Agregar 🔥 (reciente)' }))
    expect((await subirYObtener()).capas).toHaveLength(3)
  })

  it('un paquete de imagenes registrado suma una pestana y agrega capas de imagen', async () => {
    registrarPaquete({ id: 'fiesta', etiqueta: 'Fiesta', tipo: 'imagen', items: [{ id: 'gorro', etiqueta: 'Gorro', url: '/stickers/gorro.webp' }] })
    window.localStorage.clear()
    dibujar()
    await marco()
    await herramienta('Stickers')
    await userEvent.click(screen.getByRole('tab', { name: 'Fiesta' }))
    expect(screen.getByRole('tab', { name: 'Fiesta' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar Gorro' }))
    const capa = (await subirYObtener()).capas[0]
    expect(capa).toMatchObject({ tipo: 'sticker', paquete: 'fiesta', stickerId: 'gorro' })
    expect(screen.getByRole('button', { name: 'Capa 1: Gorro' })).toBeInTheDocument()
  })

  it('los emoji se mezclan con los textos en la misma lista de capas', async () => {
    dibujar()
    await marco()
    await herramienta('Stickers')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar 🔥' }))
    await herramienta('Texto')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    const nombres = within(screen.getByRole('list', { name: 'Capas' })).getAllByRole('button', { name: /^Capa \d/ }).map((b) => b.getAttribute('aria-label'))
    expect(nombres).toEqual(['Capa 1: 🔥', 'Capa 2: Tu texto'])
  })

  it('el marco se elige entre cuatro y se exporta', async () => {
    dibujar()
    await marco()
    await herramienta('Marco')
    for (const nombre of ['Sin marco', 'Fino', 'Grueso', 'Polaroid']) expect(screen.getByRole('button', { name: nombre })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sin marco' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Polaroid' }))
    expect(screen.getByRole('button', { name: 'Polaroid' })).toHaveAttribute('aria-pressed', 'true')
    expect((await subirYObtener()).marco).toBe('polaroid')
  })
})
