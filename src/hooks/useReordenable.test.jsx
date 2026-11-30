import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useReordenable } from './useReordenable'

const NOMBRES = ['Uno', 'Dos', 'Tres', 'Cuatro']

function Lista({ alMover }) {
  const r = useReordenable({ cantidad: NOMBRES.length, alMover })
  return (
    <>
      <ul>
        {NOMBRES.map((nombre, i) => (
          <li key={nombre} ref={r.refFila(i)} data-testid={`fila-${i}`} {...r.estadoFila(i)}>
            <button type="button" aria-label={`Mover ${nombre}`} {...r.propsAsa(i)} />
            {nombre}
          </li>
        ))}
      </ul>
      <p role="status" data-testid="anuncio">
        {r.anuncio}
      </p>
    </>
  )
}

/** Cuatro filas de 50 px apiladas: centros en 25, 75, 125 y 175. */
function medirFilas() {
  NOMBRES.forEach((_, i) => {
    screen.getByTestId(`fila-${i}`).getBoundingClientRect = () => ({ top: i * 50, bottom: i * 50 + 50, height: 50, left: 0, right: 300, width: 300, x: 0, y: i * 50 })
  })
}
const asa = (nombre) => {
  const a = screen.getByRole('button', { name: `Mover ${nombre}` })
  a.setPointerCapture = vi.fn()
  return a
}

describe('useReordenable (puntero)', () => {
  it('arrastrar el asa hasta otra fila llama alMover(desde, hasta) al soltar', () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    const a = asa('Uno')
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 25 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 135 })
    fireEvent.pointerUp(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 135 })
    expect(alMover).toHaveBeenCalledWith(0, 2)
  })

  it('un clic o un movimiento minimo no reordena', () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    const a = asa('Dos')
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 75 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 77 })
    fireEvent.pointerUp(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 77 })
    expect(alMover).not.toHaveBeenCalled()
  })

  it('soltar sobre la misma fila no llama a alMover', () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    const a = asa('Tres')
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 125 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 160 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 128 })
    fireEvent.pointerUp(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 128 })
    expect(alMover).not.toHaveBeenCalled()
  })

  it('durante el arrastre la fila tomada sigue al puntero y las de en medio dejan lugar con un indicador de destino', () => {
    render(<Lista alMover={vi.fn()} />)
    medirFilas()
    const a = asa('Uno')
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 25 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 135 })
    const f = (i) => screen.getByTestId(`fila-${i}`)
    expect(f(0)).toHaveAttribute('data-arrastre', 'tomada')
    expect(f(0).style.transform).toBe('translateY(110px)')
    expect(f(1)).toHaveAttribute('data-arrastre', 'desplazada')
    expect(f(1).style.transform).toBe('translateY(-50px)')
    expect(f(2).style.transform).toBe('translateY(-50px)')
    expect(f(3).style.transform).toBe('')
    expect(f(2)).toHaveAttribute('data-destino', 'abajo')
    expect(f(1)).not.toHaveAttribute('data-destino')
    fireEvent.pointerUp(a, { pointerId: 1, pointerType: 'mouse' })
    for (let i = 0; i < 4; i += 1) {
      expect(f(i)).not.toHaveAttribute('data-arrastre')
      expect(f(i).style.transform).toBe('')
    }
  })

  it('hacia arriba el indicador queda arriba de la fila de destino', () => {
    render(<Lista alMover={vi.fn()} />)
    medirFilas()
    const a = asa('Cuatro')
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 175 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 60 })
    expect(screen.getByTestId('fila-1')).toHaveAttribute('data-destino', 'arriba')
    expect(screen.getByTestId('fila-1').style.transform).toBe('translateY(50px)')
  })

  it('con el tacto el asa arranca el arrastre de inmediato (sin pulsacion larga)', () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    const a = asa('Dos')
    fireEvent.pointerDown(a, { pointerId: 7, pointerType: 'touch', clientX: 10, clientY: 75 })
    fireEvent.pointerMove(a, { pointerId: 7, pointerType: 'touch', clientX: 10, clientY: 170 })
    fireEvent.pointerUp(a, { pointerId: 7, pointerType: 'touch' })
    expect(alMover).toHaveBeenCalledWith(1, 3)
  })

  it('cancelar el puntero (pointercancel) no reordena', () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    const a = asa('Uno')
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 25 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 135 })
    fireEvent.pointerCancel(a, { pointerId: 1, pointerType: 'mouse' })
    expect(alMover).not.toHaveBeenCalled()
    expect(screen.getByTestId('fila-0')).not.toHaveAttribute('data-arrastre')
  })

  it('el boton secundario del raton no arrastra', () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    const a = asa('Uno')
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: 'mouse', button: 2, clientX: 10, clientY: 25 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 135 })
    fireEvent.pointerUp(a, { pointerId: 1, pointerType: 'mouse' })
    expect(alMover).not.toHaveBeenCalled()
  })

  it('anuncia el resultado al soltar', () => {
    render(<Lista alMover={vi.fn()} />)
    medirFilas()
    const a = asa('Uno')
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 10, clientY: 25 })
    fireEvent.pointerMove(a, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 135 })
    fireEvent.pointerUp(a, { pointerId: 1, pointerType: 'mouse' })
    expect(screen.getByTestId('anuncio')).toHaveTextContent('Soltado en la posición 3 de 4')
  })
})

describe('useReordenable (teclado)', () => {
  it('Espacio toma, las flechas mueven y Espacio suelta: alMover(desde, hasta) y anuncios', async () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    asa('Uno').focus()
    await userEvent.keyboard(' ')
    expect(screen.getByTestId('anuncio')).toHaveTextContent('Elemento tomado, posición 1 de 4')
    expect(screen.getByRole('button', { name: 'Mover Uno' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByTestId('anuncio')).toHaveTextContent('Movido a la posición 2 de 4')
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByTestId('anuncio')).toHaveTextContent('Movido a la posición 3 de 4')
    expect(alMover).not.toHaveBeenCalled()
    await userEvent.keyboard(' ')
    expect(alMover).toHaveBeenCalledWith(0, 2)
    expect(screen.getByTestId('anuncio')).toHaveTextContent('Soltado en la posición 3 de 4')
    expect(screen.getByRole('button', { name: 'Mover Uno' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('Enter tambien toma y suelta', async () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    asa('Cuatro').focus()
    await userEvent.keyboard('{Enter}{ArrowUp}{Enter}')
    expect(alMover).toHaveBeenCalledWith(3, 2)
  })

  it('no pasa de los extremos', async () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    asa('Uno').focus()
    await userEvent.keyboard(' {ArrowUp}{ArrowUp} ')
    expect(alMover).not.toHaveBeenCalled()
    asa('Cuatro').focus()
    await userEvent.keyboard(' {ArrowDown}{ArrowDown} ')
    expect(alMover).not.toHaveBeenCalled()
  })

  it('Escape cancela sin reordenar y sin cerrar nada de afuera', async () => {
    const alMover = vi.fn()
    const alEscape = vi.fn()
    document.addEventListener('keydown', alEscape)
    render(<Lista alMover={alMover} />)
    medirFilas()
    asa('Dos').focus()
    await userEvent.keyboard(' {ArrowDown}{Escape}')
    expect(alMover).not.toHaveBeenCalled()
    expect(screen.getByTestId('anuncio')).toHaveTextContent('Movimiento cancelado')
    expect(screen.getByRole('button', { name: 'Mover Dos' })).toHaveAttribute('aria-pressed', 'false')
    expect(alEscape.mock.calls.some(([e]) => e.key === 'Escape')).toBe(false)
    document.removeEventListener('keydown', alEscape)
  })

  it('las flechas sin haber tomado el elemento no hacen nada (siguen siendo del navegador)', async () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    asa('Uno').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(alMover).not.toHaveBeenCalled()
    expect(screen.getByTestId('anuncio')).toHaveTextContent('')
  })

  it('al perder el foco con un elemento tomado se cancela', async () => {
    const alMover = vi.fn()
    render(<Lista alMover={alMover} />)
    medirFilas()
    asa('Uno').focus()
    await userEvent.keyboard(' {ArrowDown}')
    act(() => asa('Dos').focus())
    expect(screen.getByRole('button', { name: 'Mover Uno' })).toHaveAttribute('aria-pressed', 'false')
    expect(alMover).not.toHaveBeenCalled()
  })

  it('al tomar con el teclado la fila elevada muestra el destino y las de en medio se corren', async () => {
    render(<Lista alMover={vi.fn()} />)
    medirFilas()
    asa('Uno').focus()
    await userEvent.keyboard(' {ArrowDown}')
    expect(screen.getByTestId('fila-0')).toHaveAttribute('data-arrastre', 'tomada')
    expect(screen.getByTestId('fila-1').style.transform).toBe('translateY(-50px)')
    expect(screen.getByTestId('fila-1')).toHaveAttribute('data-destino', 'abajo')
  })
})
