import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import PistaFototeca from './PistaFototeca'

const CLAVE = 'pista-fototeca:u1'

function dibujar(props = {}) {
  const onElegir = vi.fn()
  const onEditar = vi.fn()
  const r = render(<PistaFototeca usuarioId="u1" onElegir={onElegir} onEditar={onEditar} {...props} />)
  return { onElegir, onEditar, ...r }
}

beforeEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('PistaFototeca', () => {
  it('muestra la sugerencia con los cuatro ejemplos', () => {
    dibujar()
    expect(screen.getByText(/¿Sabías que podés cambiarle el nombre a tu Fototeca\?/)).toBeInTheDocument()
    for (const nombre of ['Mis salidas', 'Noches', 'Mis fotitos', 'Recuerdos']) {
      expect(screen.getByRole('button', { name: `Llamarla «${nombre}»` })).toBeInTheDocument()
    }
  })

  it('tocar un ejemplo la renombra directamente', async () => {
    const { onElegir } = dibujar()
    await userEvent.click(screen.getByRole('button', { name: 'Llamarla «Noches»' }))
    expect(onElegir).toHaveBeenCalledWith('Noches')
  })

  it('tocar el texto o el lápiz abre el cambio de nombre', async () => {
    const { onEditar } = dibujar()
    await userEvent.click(screen.getByRole('button', { name: 'Cambiarle el nombre' }))
    expect(onEditar).toHaveBeenCalledTimes(1)
  })

  it('la × la descarta para siempre (por usuario)', async () => {
    const { container } = dibujar()
    await userEvent.click(screen.getByRole('button', { name: 'Descartar la sugerencia' }))
    expect(container).toBeEmptyDOMElement()
    expect(window.localStorage.getItem(CLAVE)).toBe('1')
  })

  it('si ya se descartó no aparece', () => {
    window.localStorage.setItem(CLAVE, '1')
    const { container } = dibujar()
    expect(container).toBeEmptyDOMElement()
  })

  it('el descarte de otra persona en el mismo navegador no cuenta', () => {
    window.localStorage.setItem('pista-fototeca:otra', '1')
    dibujar()
    expect(screen.getByText(/¿Sabías que podés/)).toBeInTheDocument()
  })

  it('sin usuario no se muestra', () => {
    const { container } = dibujar({ usuarioId: undefined })
    expect(container).toBeEmptyDOMElement()
  })

  it('sin localStorage igual funciona y el descarte vale mientras dure la sesión', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    const { container } = dibujar()
    expect(screen.getByText(/¿Sabías que podés/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Descartar la sugerencia' }))
    expect(container).toBeEmptyDOMElement()
  })
})
