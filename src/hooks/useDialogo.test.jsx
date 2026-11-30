import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useDialogo } from './useDialogo'

function Dialogo({ opciones, onCerrar = () => {} }) {
  const ref = useDialogo(true, onCerrar, opciones)
  return (
    <div ref={ref} role="dialog" aria-label="Prueba">
      <button type="button">Primero</button>
      <button type="button">Ultimo</button>
    </div>
  )
}

describe('useDialogo', () => {
  it('por defecto enfoca el primer control', () => {
    render(<Dialogo />)
    expect(screen.getByRole('button', { name: 'Primero' })).toHaveFocus()
  })

  it('con focoInicial "contenedor" enfoca el dialogo y no un control (sin anillo tras un clic)', () => {
    render(<Dialogo opciones={{ focoInicial: 'contenedor' }} />)
    const dialogo = screen.getByRole('dialog', { name: 'Prueba' })
    expect(dialogo).toHaveFocus()
    expect(dialogo).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('button', { name: 'Primero' })).not.toHaveFocus()
  })

  it('desde el contenedor, Tab va al primer control y Shift+Tab al ultimo (el foco no se escapa)', async () => {
    render(<Dialogo opciones={{ focoInicial: 'contenedor' }} />)
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Primero' })).toHaveFocus()
    screen.getByRole('dialog').focus()
    await userEvent.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Ultimo' })).toHaveFocus()
  })

  it('Escape cierra tambien con el foco en el contenedor', async () => {
    const onCerrar = vi.fn()
    render(<Dialogo opciones={{ focoInicial: 'contenedor' }} onCerrar={onCerrar} />)
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalled()
  })
})

describe('useDialogo con diálogos apilados', () => {
  function Apilados({ cerrarA, cerrarB }) {
    return (
      <>
        <Dialogo onCerrar={cerrarA} />
        <div>
          <DialogoB onCerrar={cerrarB} />
        </div>
      </>
    )
  }
  function DialogoB({ onCerrar }) {
    const ref = useDialogo(true, onCerrar)
    return (
      <div ref={ref} role="dialog" aria-label="Encima">
        <button type="button">Aceptar</button>
      </div>
    )
  }

  it('Escape solo lo atiende el de arriba (el último que se abrió)', async () => {
    const cerrarA = vi.fn()
    const cerrarB = vi.fn()
    render(<Apilados cerrarA={cerrarA} cerrarB={cerrarB} />)
    await userEvent.keyboard('{Escape}')
    expect(cerrarB).toHaveBeenCalledTimes(1)
    expect(cerrarA).not.toHaveBeenCalled()
  })

  it('al cerrarse el de arriba, el de abajo vuelve a atender Escape', async () => {
    const cerrarA = vi.fn()
    const { rerender } = render(<Apilados cerrarA={cerrarA} cerrarB={() => {}} />)
    rerender(<Dialogo onCerrar={cerrarA} />)
    await userEvent.keyboard('{Escape}')
    expect(cerrarA).toHaveBeenCalledTimes(1)
  })
})
