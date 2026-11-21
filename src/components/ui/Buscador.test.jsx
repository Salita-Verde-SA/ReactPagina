import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Buscador from './Buscador'

describe('Buscador', () => {
  it('el mini botón circular de la derecha envía el texto recortado', async () => {
    const alEnviar = vi.fn()
    render(<Buscador onEnviar={alEnviar} etiqueta="Buscar algo" />)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar algo' }), '  techno ')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar búsqueda' }))
    expect(alEnviar).toHaveBeenCalledWith('techno')
  })

  it('con el campo vacío no envía; Enter también envía', async () => {
    const alEnviar = vi.fn()
    render(<Buscador onEnviar={alEnviar} />)
    await userEvent.click(screen.getByRole('button', { name: 'Enviar búsqueda' }))
    expect(alEnviar).not.toHaveBeenCalled()
    await userEvent.type(screen.getByRole('searchbox'), 'jazz{Enter}')
    expect(alEnviar).toHaveBeenCalledWith('jazz')
  })

  it('el ícono decorativo no queda a la izquierda: el único ícono está dentro del botón', () => {
    const { container } = render(<Buscador />)
    const iconos = container.querySelectorAll('svg')
    expect(iconos).toHaveLength(1)
    expect(iconos[0].closest('button')).not.toBeNull()
  })
})
