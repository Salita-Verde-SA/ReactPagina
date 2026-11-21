import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act, fireEvent } from '@testing-library/react'
import { ToastProvider, useToast } from './Toast'

let api
function Consumidor() {
  api = useToast()
  return null
}
function montar() {
  return render(
    <ToastProvider>
      <Consumidor />
    </ToastProvider>
  )
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('Toast', () => {
  it('un aviso de éxito se anuncia con role="status"', () => {
    montar()
    act(() => { api.avisar({ tipo: 'exito', texto: 'Evento guardado.' }) })
    expect(screen.getByRole('status')).toHaveTextContent('Evento guardado.')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('un aviso informativo también usa role="status"', () => {
    montar()
    act(() => { api.avisar({ texto: 'Enlace copiado.' }) })
    expect(screen.getByRole('status')).toHaveTextContent('Enlace copiado.')
  })

  it('un error se anuncia con role="alert"', () => {
    montar()
    act(() => { api.avisar({ tipo: 'error', texto: 'No se pudo guardar.' }) })
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar.')
  })

  it('se cierra solo a los 4 segundos', () => {
    montar()
    act(() => { api.avisar({ tipo: 'exito', texto: 'Listo.' }) })
    act(() => { vi.advanceTimersByTime(3900) })
    expect(screen.getByText('Listo.')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(200) })
    expect(screen.queryByText('Listo.')).toBeNull()
  })

  it('pasar el mouse pausa el cierre y al salir continúa con el tiempo restante', () => {
    montar()
    act(() => { api.avisar({ tipo: 'exito', texto: 'Pausable.' }) })
    const aviso = screen.getByRole('status')
    act(() => { vi.advanceTimersByTime(3000) })
    fireEvent.mouseEnter(aviso)
    act(() => { vi.advanceTimersByTime(10000) })
    expect(screen.getByText('Pausable.')).toBeInTheDocument()
    fireEvent.mouseLeave(aviso)
    act(() => { vi.advanceTimersByTime(900) })
    expect(screen.getByText('Pausable.')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(200) })
    expect(screen.queryByText('Pausable.')).toBeNull()
  })

  it('el foco dentro del aviso también pausa el cierre', () => {
    montar()
    act(() => { api.avisar({ texto: 'Con foco.', accion: { texto: 'Deshacer', onClick: () => {} } }) })
    const boton = screen.getByRole('button', { name: 'Deshacer' })
    fireEvent.focus(boton)
    act(() => { vi.advanceTimersByTime(8000) })
    expect(screen.getByText('Con foco.')).toBeInTheDocument()
    fireEvent.blur(boton)
    act(() => { vi.advanceTimersByTime(4100) })
    expect(screen.queryByText('Con foco.')).toBeNull()
  })

  it('la acción opcional llama a su callback y cierra el aviso', () => {
    const onClick = vi.fn()
    montar()
    act(() => { api.avisar({ texto: 'Evento eliminado.', accion: { texto: 'Deshacer', onClick } }) })
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Evento eliminado.')).toBeNull()
  })

  it('el botón de cerrar lo descarta y tiene nombre accesible', () => {
    montar()
    act(() => { api.avisar({ texto: 'Cerrame.' }) })
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }))
    expect(screen.queryByText('Cerrame.')).toBeNull()
  })

  it('apila varios avisos', () => {
    montar()
    act(() => {
      api.avisar({ texto: 'Uno.' })
      api.avisar({ texto: 'Dos.' })
    })
    expect(screen.getByText('Uno.')).toBeInTheDocument()
    expect(screen.getByText('Dos.')).toBeInTheDocument()
  })

  it('el ícono es decorativo', () => {
    const { container } = montar()
    act(() => { api.avisar({ tipo: 'exito', texto: 'Ok.' }) })
    expect(container.ownerDocument.querySelector('.ui-toast svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('useToast fuera del proveedor no rompe y no hace nada', () => {
    let fuera
    function Suelto() { fuera = useToast(); return null }
    render(<Suelto />)
    expect(() => fuera.avisar({ texto: 'x' })).not.toThrow()
  })
})
