import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useState } from 'react'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: { interacciones: vi.fn(), comentarios: vi.fn() },
}))
let reducido = false
vi.mock('../../hooks/usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: () => reducido }))

import { InteraccionesFotoService } from '../../services/interaccionesFotoService'
import { ToastProvider } from '../feedback/Toast'
import VisorFotos from './VisorFotos'

const fotos = [1, 2, 3].map((n) => ({ id: `f${n}`, url: `/api/usuarios/u1/fototeca/fotos/f${n}`, ancho: 4, alto: 5, leyenda: null }))

function dibujar(props = {}) {
  const onCerrar = vi.fn()
  function Padre() {
    const [indice, setIndice] = useState(0)
    return (
      <MemoryRouter>
        <ToastProvider>
          <VisorFotos fotos={fotos} indice={indice} onCambiar={setIndice} onCerrar={onCerrar} duenioId="u1" {...props} />
        </ToastProvider>
      </MemoryRouter>
    )
  }
  render(<Padre />)
  return { onCerrar }
}

const escenario = () => screen.getByTestId('visor-escenario')
const dedo = (x, y) => ({ touches: [{ clientX: x, clientY: y }], changedTouches: [{ clientX: x, clientY: y }] })
const raiz = () => screen.getByRole('dialog', { name: 'Fotos' })

/** Un gesto completo: toca en (0, 0), mueve a (dx, dy) y suelta. */
function gesto(dx, dy, { soltar = true } = {}) {
  fireEvent.touchStart(escenario(), dedo(100, 300))
  fireEvent.touchMove(escenario(), dedo(100 + dx, 300 + dy))
  if (soltar) fireEvent.touchEnd(escenario(), dedo(100 + dx, 300 + dy))
}

beforeEach(() => {
  reducido = false
  InteraccionesFotoService.interacciones.mockReset().mockResolvedValue({ meGusta: false, comentariosCerrados: false, amigosMeGusta: { muestra: [], cantidad: 0 } })
  InteraccionesFotoService.comentarios.mockReset().mockResolvedValue({ contenido: [], siguiente: null, cerrados: false })
})

describe('VisorFotos (gestos verticales en el celular)', () => {
  it('deslizar hacia abajo cierra el visor', () => {
    const { onCerrar } = dibujar()
    gesto(5, 140)
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  it('un gesto hacia abajo corto no cierra y la foto vuelve a su lugar', () => {
    const { onCerrar } = dibujar()
    gesto(0, 40)
    expect(onCerrar).not.toHaveBeenCalled()
    expect(raiz().style.getPropertyValue('--visor-dy')).toBe('')
  })

  it('mientras baja el dedo la foto lo sigue y el fondo se desvanece', () => {
    dibujar()
    gesto(0, 100, { soltar: false })
    expect(raiz().style.getPropertyValue('--visor-dy')).toBe('100px')
    expect(Number(raiz().style.getPropertyValue('--visor-fondo'))).toBeCloseTo(0.667, 2)
    fireEvent.touchEnd(escenario(), dedo(100, 400))
  })

  it('hacia arriba no arrastra la foto y al soltar abre los comentarios', async () => {
    const { onCerrar } = dibujar()
    await waitFor(() => expect(InteraccionesFotoService.interacciones).toHaveBeenCalled())
    await screen.findByRole('button', { name: 'Comentarios' })
    gesto(0, -120, { soltar: false })
    expect(raiz().style.getPropertyValue('--visor-dy')).toBe('0px')
    fireEvent.touchEnd(escenario(), dedo(100, 180))
    expect(await screen.findByRole('dialog', { name: 'Comentarios' })).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('el gesto horizontal sigue cambiando de foto y no cierra', () => {
    const { onCerrar } = dibujar()
    gesto(-90, 10)
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
    gesto(90, -10)
    expect(screen.getByText('1 de 3')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('con movimiento reducido no acompaña al dedo pero sí cierra al soltar', () => {
    reducido = true
    const { onCerrar } = dibujar()
    gesto(0, 140, { soltar: false })
    expect(raiz().style.getPropertyValue('--visor-dy')).toBe('')
    fireEvent.touchEnd(escenario(), dedo(100, 440))
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  it('sin interacciones (sin dueño) subir no abre nada', () => {
    dibujar({ duenioId: null })
    gesto(0, -120)
    expect(screen.queryByRole('dialog', { name: 'Comentarios' })).toBeNull()
  })

  it('con los comentarios abiertos un gesto sobre el escenario no cierra el visor', async () => {
    const { onCerrar } = dibujar()
    await screen.findByRole('button', { name: 'Comentarios' })
    gesto(0, -120)
    await screen.findByRole('dialog', { name: 'Comentarios' })
    gesto(0, 140)
    expect(onCerrar).not.toHaveBeenCalled()
  })
})
