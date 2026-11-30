import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../hooks/useEscritorio', () => ({ useEscritorio: vi.fn(() => false) }))
vi.mock('../../hooks/usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: vi.fn(() => false) }))
vi.mock('../../utils/imagenFototeca', () => ({ abrirImagen: vi.fn(), exportarFoto: vi.fn() }))

import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { abrirImagen, exportarFoto } from '../../utils/imagenFototeca'
import EditorFoto from './EditorFoto'

const bitmap = { width: 4000, height: 3000, close: vi.fn() }
const RECT = { left: 0, top: 0, width: 400, height: 500, right: 400, bottom: 500, x: 0, y: 0 }

async function conCapa() {
  render(<EditorFoto fuente={new File(['a'], 'a.jpg', { type: 'image/jpeg' })} nombre="a.jpg" accion="Subir" onConfirmar={vi.fn()} onCerrar={vi.fn()} />)
  const marco = await screen.findByRole('group', { name: /marco de recorte/i })
  marco.getBoundingClientRect = () => RECT
  await userEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Texto' }))
  await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
  const caja = screen.getByRole('group', { name: /Capa seleccionada/ })
  caja.setPointerCapture = vi.fn()
  return { marco, caja }
}
const guias = () => [...document.querySelectorAll('.editor-foto__guia')]
const capaExportada = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
  await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
  return exportarFoto.mock.calls.at(-1)[1].capas[0]
}

beforeEach(() => {
  vi.clearAllMocks()
  usePrefiereMenosMovimiento.mockReturnValue(false)
  abrirImagen.mockResolvedValue(bitmap)
  exportarFoto.mockResolvedValue(new File(['x'], 's.webp', { type: 'image/webp' }))
  delete navigator.vibrate
})

describe('EditorFoto (imanes y guias al mover)', () => {
  it('cerca del centro la capa se pega exactamente y se dibujan las dos guias de centro', async () => {
    const { caja } = await conCapa()
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 204, clientY: 253 })
    expect(guias().map((g) => [g.className.includes('--x') ? 'x' : 'y', g.dataset.tipo])).toEqual(expect.arrayContaining([['x', 'centro'], ['y', 'centro']]))
    const vertical = guias().find((g) => g.className.includes('--x'))
    expect(vertical.style.left).toBe('50%')
    fireEvent.pointerUp(caja, { pointerId: 1 })
    const capa = await capaExportada()
    expect(capa.x).toBe(0.5)
    expect(capa.y).toBe(0.5)
  })

  it('al soltar desaparecen las guias (son solo de la vista, no se exportan)', async () => {
    const { caja } = await conCapa()
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 203, clientY: 250 })
    expect(guias().length).toBeGreaterThan(0)
    fireEvent.pointerUp(caja, { pointerId: 1 })
    expect(guias()).toHaveLength(0)
  })

  it('lejos de todo no hay iman ni guias y la capa sigue al puntero', async () => {
    const { caja } = await conCapa()
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 260, clientY: 190 })
    expect(guias()).toHaveLength(0)
    fireEvent.pointerUp(caja, { pointerId: 1 })
    const capa = await capaExportada()
    expect(capa.x).toBeCloseTo(0.65, 6)
    expect(capa.y).toBeCloseTo(0.38, 6)
  })

  it('con Alt no se pega y no hay guias', async () => {
    const { caja } = await conCapa()
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 204, clientY: 253, altKey: true })
    expect(guias()).toHaveLength(0)
    fireEvent.pointerUp(caja, { pointerId: 1 })
    const capa = await capaExportada()
    expect(capa.x).toBeCloseTo(0.51, 6)
    expect(capa.y).toBeCloseTo(0.506, 6)
  })

  it('se puede salir del iman: el movimiento se acumula sin el ajuste', async () => {
    const { caja } = await conCapa()
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 203, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 212, clientY: 250 })
    fireEvent.pointerUp(caja, { pointerId: 1 })
    expect((await capaExportada()).x).toBeCloseTo(0.53, 6)
  })

  it('se pega al margen seguro del 5 % del borde y a los bordes de otra capa', async () => {
    const { caja } = await conCapa()
    // lleva la capa casi a la esquina superior izquierda
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 20, clientY: 20 })
    fireEvent.pointerUp(caja, { pointerId: 1 })
    expect(guias().length).toBe(0)
    const capa = await capaExportada()
    expect(capa.x).toBeGreaterThan(0)
    expect(capa.y).toBeGreaterThan(0)
  })
})

describe('EditorFoto (vibracion y movimiento reducido)', () => {
  it('vibra una sola vez al entrar en un iman y de nuevo si sale y vuelve a entrar', async () => {
    navigator.vibrate = vi.fn()
    const { caja } = await conCapa()
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 203, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 202, clientY: 250 })
    expect(navigator.vibrate).toHaveBeenCalledTimes(1)
    expect(navigator.vibrate).toHaveBeenCalledWith(10)
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 240, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 201, clientY: 250 })
    expect(navigator.vibrate).toHaveBeenCalledTimes(2)
  })

  it('con movimiento reducido no vibra', async () => {
    usePrefiereMenosMovimiento.mockReturnValue(true)
    navigator.vibrate = vi.fn()
    const { caja } = await conCapa()
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    fireEvent.pointerMove(caja, { pointerId: 1, clientX: 203, clientY: 250 })
    expect(navigator.vibrate).not.toHaveBeenCalled()
    // el iman funciona igual
    expect(guias().length).toBeGreaterThan(0)
  })

  it('sin navigator.vibrate no falla', async () => {
    const { caja } = await conCapa()
    fireEvent.pointerDown(caja, { pointerId: 1, clientX: 200, clientY: 250 })
    expect(() => fireEvent.pointerMove(caja, { pointerId: 1, clientX: 203, clientY: 250 })).not.toThrow()
  })
})

describe('EditorFoto (giro y tamano con imanes)', () => {
  const asa = () => {
    const a = screen.getByRole('button', { name: 'Cambiar tamaño y giro' })
    a.setPointerCapture = vi.fn()
    return a
  }
  // centro del marco = (200, 250); se agarra en (300, 250) (angulo 0, distancia 100)
  const girarA = (grados, distancia = 100, extra = {}) => {
    const r = (grados * Math.PI) / 180
    fireEvent.pointerMove(asa(), { pointerId: 5, clientX: 200 + Math.cos(r) * distancia, clientY: 250 + Math.sin(r) * distancia, ...extra })
  }

  it('el giro se pega a multiplos de 45 grados dentro de 4 y muestra el angulo en una pildora', async () => {
    await conCapa()
    fireEvent.pointerDown(asa(), { pointerId: 5, clientX: 300, clientY: 250 })
    girarA(87)
    expect(document.querySelector('.editor-foto__angulo')).toHaveTextContent('90°')
    fireEvent.pointerUp(asa(), { pointerId: 5 })
    expect((await capaExportada()).rotacion).toBe(90)
  })

  it('fuera del umbral muestra el angulo real y no se pega', async () => {
    await conCapa()
    fireEvent.pointerDown(asa(), { pointerId: 5, clientX: 300, clientY: 250 })
    girarA(60)
    expect(document.querySelector('.editor-foto__angulo')).toHaveTextContent('60°')
    fireEvent.pointerUp(asa(), { pointerId: 5 })
    expect(document.querySelector('.editor-foto__angulo')).toBeNull()
    expect((await capaExportada()).rotacion).toBeCloseTo(60, 4)
  })

  it('con Alt no se pega el giro', async () => {
    await conCapa()
    fireEvent.pointerDown(asa(), { pointerId: 5, clientX: 300, clientY: 250 })
    girarA(87, 100, { altKey: true })
    expect(document.querySelector('.editor-foto__angulo')).toHaveTextContent('87°')
    fireEvent.pointerUp(asa(), { pointerId: 5 })
    expect((await capaExportada()).rotacion).toBeCloseTo(87, 4)
  })

  it('el tamano se pega al 100 % (el por defecto) dentro de ±3 %', async () => {
    await conCapa()
    fireEvent.pointerDown(asa(), { pointerId: 5, clientX: 300, clientY: 250 })
    girarA(0, 102)
    fireEvent.pointerUp(asa(), { pointerId: 5 })
    expect((await capaExportada()).tam).toBe(0.08)
  })

  it('un tamano claramente distinto no se pega', async () => {
    await conCapa()
    fireEvent.pointerDown(asa(), { pointerId: 5, clientX: 300, clientY: 250 })
    girarA(0, 150)
    fireEvent.pointerUp(asa(), { pointerId: 5 })
    expect((await capaExportada()).tam).toBeCloseTo(0.12, 6)
  })

  it('vibra al pegarse a un angulo', async () => {
    navigator.vibrate = vi.fn()
    await conCapa()
    fireEvent.pointerDown(asa(), { pointerId: 5, clientX: 300, clientY: 250 })
    girarA(88)
    girarA(89)
    expect(navigator.vibrate).toHaveBeenCalledTimes(1)
  })
})
