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

  describe('variante en línea (header móvil)', () => {
    it('lleva la lupa a la izquierda del campo y envía igual', async () => {
      const alEnviar = vi.fn()
      const { container } = render(<Buscador variante="linea" onEnviar={alEnviar} />)
      expect(container.querySelector('form')).toHaveClass('ui-buscador--linea')
      const form = container.querySelector('form')
      const enviar = screen.getByRole('button', { name: 'Enviar búsqueda' })
      expect(enviar.compareDocumentPosition(screen.getByRole('searchbox')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(form.contains(enviar)).toBe(true)
      await userEvent.type(screen.getByRole('searchbox'), 'jazz{Enter}')
      expect(alEnviar).toHaveBeenCalledWith('jazz')
    })

    it('con texto ofrece "Borrar búsqueda": vacía el campo y devuelve el foco; sin texto no aparece', async () => {
      const alCambiar = vi.fn()
      render(<Buscador variante="linea" limpiable onCambio={alCambiar} />)
      expect(screen.queryByRole('button', { name: 'Borrar búsqueda' })).toBeNull()
      await userEvent.type(screen.getByRole('searchbox'), 'ab')
      await userEvent.click(screen.getByRole('button', { name: 'Borrar búsqueda' }))
      expect(screen.getByRole('searchbox')).toHaveValue('')
      expect(screen.getByRole('searchbox')).toHaveFocus()
      expect(alCambiar).toHaveBeenLastCalledWith('')
      expect(screen.queryByRole('button', { name: 'Borrar búsqueda' })).toBeNull()
    })

    it('la variante por defecto no ofrece borrar aunque haya texto', async () => {
      render(<Buscador />)
      await userEvent.type(screen.getByRole('searchbox'), 'ab')
      expect(screen.queryByRole('button', { name: 'Borrar búsqueda' })).toBeNull()
    })
  })
})
