import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../hooks/useEsMovil', () => ({ useEsMovil: vi.fn(() => false) }))
vi.mock('../../services/borradoresService', () => ({
  BorradoresService: {
    urlMiniatura: (b) => `/api${(b.miniatura ?? b.imagen).replace(/^\/api/, '')}`,
  },
}))

import HojaBorradores, { EntradaBorradores } from './BorradoresFototeca'

const borrador = (id, extra = {}) => ({
  id,
  estado: { v: 1 },
  ancho: 640,
  alto: 800,
  imagen: `/api/usuarios/me/fototeca/borradores/${id}/imagen?v=1`,
  miniatura: `/api/usuarios/me/fototeca/borradores/${id}/miniatura?v=1`,
  actualizado: '2026-11-20T10:00:00Z',
  ...extra,
})

describe('EntradaBorradores', () => {
  it('muestra la cantidad y abre al tocarla', async () => {
    const onClick = vi.fn()
    render(<EntradaBorradores cantidad={3} onClick={onClick} />)
    const boton = screen.getByRole('button', { name: 'Borradores (3)' })
    await userEvent.click(boton)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('sin borradores no se dibuja nada', () => {
    const { container } = render(<EntradaBorradores cantidad={0} onClick={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('HojaBorradores', () => {
  function abrir(props = {}) {
    const manejadores = { onAbrir: vi.fn(), onEliminar: vi.fn(), onCerrar: vi.fn() }
    render(<HojaBorradores borradores={[borrador('a'), borrador('b', { miniatura: null })]} {...manejadores} {...props} />)
    return manejadores
  }

  it('es una hoja con la grilla de miniaturas y el aviso de privacidad y caducidad', () => {
    abrir()
    expect(screen.getByRole('dialog', { name: 'Borradores' })).toBeInTheDocument()
    expect(screen.getByText(/solo vos/i)).toBeInTheDocument()
    expect(screen.getByText(/30 días/)).toBeInTheDocument()
    const fotos = screen.getAllByRole('button', { name: /^Abrir borrador/ })
    expect(fotos).toHaveLength(2)
    expect(fotos[0].querySelector('img')).toHaveAttribute('src', '/api/usuarios/me/fototeca/borradores/a/miniatura?v=1')
    // sin miniatura usa la propia imagen
    expect(fotos[1].querySelector('img')).toHaveAttribute('src', '/api/usuarios/me/fototeca/borradores/b/imagen?v=1')
    expect(fotos[0].querySelector('img')).toHaveAttribute('alt', '')
  })

  it('tocar un borrador lo abre', async () => {
    const { onAbrir } = abrir()
    await userEvent.click(screen.getByRole('button', { name: 'Abrir borrador 2' }))
    expect(onAbrir).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }))
  })

  it('cada uno tiene su menu "•••" con Continuar editando y Eliminar', async () => {
    const { onAbrir, onEliminar } = abrir()
    const botones = screen.getAllByRole('button', { name: 'Opciones del borrador' })
    expect(botones).toHaveLength(2)
    await userEvent.click(botones[0])
    expect(botones[0]).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Continuar editando', 'Eliminar'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Continuar editando' }))
    expect(onAbrir).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
    await userEvent.click(screen.getAllByRole('button', { name: 'Opciones del borrador' })[1])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    expect(onEliminar).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }))
  })

  it('el menu se cierra con Escape (sin cerrar la hoja), con clic afuera y se recorre con flechas', async () => {
    const { onCerrar } = abrir()
    const boton = screen.getAllByRole('button', { name: 'Opciones del borrador' })[0]
    await userEvent.click(boton)
    expect(screen.getByRole('menuitem', { name: 'Continuar editando' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(onCerrar).not.toHaveBeenCalled()
    expect(boton).toHaveFocus()
    await userEvent.click(boton)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('el boton de cerrar de la hoja la cierra', async () => {
    const { onCerrar } = abrir()
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /cerrar borradores/i }))
    expect(onCerrar).toHaveBeenCalled()
  })
})
