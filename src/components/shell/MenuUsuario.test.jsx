import { describe, it, expect, vi } from 'vitest'
import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MenuUsuario from './MenuUsuario'

function montar(rect = { top: 8, bottom: 52, left: 1200, right: 1244, width: 44, height: 44 }) {
  const ancla = document.createElement('button')
  ancla.getBoundingClientRect = () => rect
  const anclaRef = { current: ancla }
  const menuRef = createRef()
  const r = render(
    <MemoryRouter>
      <MenuUsuario
        usuario={{ id: 'u', roles: ['USER'] }}
        isDarkMode
        toggleTheme={vi.fn()}
        onCerrar={vi.fn()}
        onLogout={vi.fn()}
        anclaRef={anclaRef}
        menuRef={menuRef}
      />
    </MemoryRouter>
  )
  return { ...r, menuRef }
}

describe('MenuUsuario', () => {
  it('va en un portal bajo body (para que el desenfoque vea el contenido, fuera del header con backdrop-filter)', () => {
    const { container } = montar()
    const menu = screen.getByRole('menu', { name: 'Cuenta' })
    expect(container.contains(menu)).toBe(false)
    expect(menu.parentElement).toBe(document.body)
  })

  it('usa la clase de vidrio de menú y expone la ref al elemento del menú', () => {
    const { menuRef } = montar()
    const menu = screen.getByRole('menu')
    expect(menu).toHaveClass('ui-menu-usuario', 'ui-vidrio-menu')
    expect(menuRef.current).toBe(menu)
  })

  it('se posiciona fijo bajo el avatar, alineado a su borde derecho', () => {
    montar({ top: 8, bottom: 52, left: 1200, right: 1244, width: 44, height: 44 })
    const menu = screen.getByRole('menu')
    expect(menu.style.top).toBe('60px')
    expect(menu.style.right).toBe(`${window.innerWidth - 1244}px`)
  })

  it('otra posición del avatar da otra posición del menú', () => {
    montar({ top: 20, bottom: 70, left: 900, right: 950, width: 50, height: 50 })
    const menu = screen.getByRole('menu')
    expect(menu.style.top).toBe('78px')
    expect(menu.style.right).toBe(`${window.innerWidth - 950}px`)
  })

  it('lista los enlaces de cuenta, el tema y cerrar sesión', () => {
    montar()
    expect(screen.getByRole('menuitem', { name: 'Perfil' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: /tema claro/i })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeInTheDocument()
  })
})
