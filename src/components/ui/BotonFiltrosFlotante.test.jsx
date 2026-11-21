import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BotonFiltrosFlotante from './BotonFiltrosFlotante'

describe('BotonFiltrosFlotante', () => {
  it('abre la hoja de filtros y expone el estado con aria', async () => {
    const onAbrir = vi.fn()
    render(<BotonFiltrosFlotante filtros={{}} abierta={false} onAbrir={onAbrir} />)
    const boton = screen.getByRole('button', { name: /^Filtros/ })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(boton).toHaveAttribute('aria-haspopup', 'dialog')
    await userEvent.click(boton)
    expect(onAbrir).toHaveBeenCalledTimes(1)
  })

  it('muestra el contador solo con filtros activos', () => {
    const { rerender, container } = render(<BotonFiltrosFlotante filtros={{}} abierta={false} onAbrir={() => {}} />)
    expect(container.querySelector('.ui-fab__contador')).toBeNull()
    rerender(<BotonFiltrosFlotante filtros={{ tipoLugar: 'BAR', genero: 'cocteleria' }} abierta={false} onAbrir={() => {}} />)
    expect(container.querySelector('.ui-fab__contador')).toHaveTextContent('2')
    expect(screen.getByRole('button', { name: /^Filtros, 2 activos/ })).toBeInTheDocument()
  })

  it('se oculta mientras la hoja está abierta', () => {
    const { container } = render(<BotonFiltrosFlotante filtros={{}} abierta onAbrir={() => {}} />)
    const boton = container.querySelector('.ui-fab')
    expect(boton).toHaveClass('ui-fab--oculto')
    expect(boton).toHaveAttribute('aria-hidden', 'true')
    expect(boton).toHaveAttribute('tabindex', '-1')
    expect(screen.queryByRole('button', { name: /^Filtros/ })).toBeNull()
  })
})
