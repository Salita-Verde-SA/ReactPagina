import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import MenuMensaje from './MenuMensaje'

function Arnes({ puedeParaTodos = true, onElegir = vi.fn(), inicial = false }) {
  const [abierto, setAbierto] = useState(inicial)
  const ancla = useRef(null)
  return (
    <div ref={ancla}>
      <MenuMensaje
        abierto={abierto}
        onCambiarAbierto={setAbierto}
        anclaRef={ancla}
        propio
        puedeParaTodos={puedeParaTodos}
        onElegir={onElegir}
      />
    </div>
  )
}

describe('MenuMensaje', () => {
  it('el botón "Más opciones" es accesible por teclado y abre el menú con foco en la primera opción', async () => {
    const user = userEvent.setup()
    render(<Arnes />)
    await user.tab()
    const boton = screen.getByRole('button', { name: 'Más opciones' })
    expect(boton).toHaveFocus()
    expect(boton).toHaveAttribute('aria-haspopup', 'menu')
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    await user.keyboard('{Enter}')
    expect(screen.getByRole('menu', { name: 'Opciones del mensaje' })).toBeInTheDocument()
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('menuitem')[0]).toHaveFocus()
  })

  it('ofrece "Eliminar para todos" solo si corresponde y "Eliminar para mí" siempre', async () => {
    const { unmount } = render(<Arnes puedeParaTodos inicial />)
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Eliminar para todos', 'Eliminar para mí'])
    unmount()
    render(<Arnes puedeParaTodos={false} inicial />)
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Eliminar para mí'])
  })

  it('elegir una opción avisa el alcance y cierra el menú', async () => {
    const onElegir = vi.fn()
    const user = userEvent.setup()
    render(<Arnes onElegir={onElegir} inicial />)
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar para mí' }))
    expect(onElegir).toHaveBeenCalledWith('mi')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Más opciones' })).toHaveFocus()
  })

  it('Eliminar para todos avisa el alcance "todos"', async () => {
    const onElegir = vi.fn()
    const user = userEvent.setup()
    render(<Arnes onElegir={onElegir} inicial />)
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar para todos' }))
    expect(onElegir).toHaveBeenCalledWith('todos')
  })

  it('las flechas recorren las opciones y Escape cierra devolviendo el foco al botón', async () => {
    const user = userEvent.setup()
    render(<Arnes inicial />)
    const items = screen.getAllByRole('menuitem')
    expect(items[0]).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(items[1]).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(items[0]).toHaveFocus() // da la vuelta
    await user.keyboard('{ArrowUp}')
    expect(items[1]).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Más opciones' })).toHaveFocus()
  })

  it('Escape no se propaga al resto de la página (no cierra la conversación)', async () => {
    const alTeclear = vi.fn((e) => e.defaultPrevented)
    document.addEventListener('keydown', alTeclear)
    const user = userEvent.setup()
    render(<Arnes inicial />)
    await user.keyboard('{Escape}')
    document.removeEventListener('keydown', alTeclear)
    expect(alTeclear).toHaveReturnedWith(true)
  })

  it('un clic afuera cierra el menú', async () => {
    const user = userEvent.setup()
    render(
      <>
        <button type="button">afuera</button>
        <Arnes inicial />
      </>
    )
    await user.click(screen.getByRole('button', { name: 'afuera' }))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
