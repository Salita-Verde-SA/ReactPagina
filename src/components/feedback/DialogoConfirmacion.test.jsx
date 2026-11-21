import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DialogoConfirmacion from './DialogoConfirmacion'
import { ConfirmarProvider, useConfirmar } from './Confirmar'

function montar(props = {}) {
  const onConfirmar = vi.fn()
  const onCancelar = vi.fn()
  render(
    <>
      <button>Fuera</button>
      <DialogoConfirmacion
        abierto
        titulo="Eliminar evento"
        mensaje="Esta acción no se puede deshacer."
        onConfirmar={onConfirmar}
        onCancelar={onCancelar}
        {...props}
      />
    </>
  )
  return { onConfirmar, onCancelar }
}

describe('DialogoConfirmacion', () => {
  it('es un diálogo modal con título y descripción accesibles', () => {
    montar()
    const dialogo = screen.getByRole('dialog', { name: 'Eliminar evento' })
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    expect(dialogo).toHaveAccessibleDescription('Esta acción no se puede deshacer.')
  })

  it('cerrado no renderiza nada', () => {
    montar({ abierto: false })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('confirmar y cancelar llaman a sus callbacks', async () => {
    const { onConfirmar, onCancelar } = montar({ textoConfirmar: 'Eliminar' })
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(onConfirmar).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancelar).toHaveBeenCalledTimes(1)
  })

  it('Escape cancela', async () => {
    const { onCancelar, onConfirmar } = montar()
    await userEvent.keyboard('{Escape}')
    expect(onCancelar).toHaveBeenCalledTimes(1)
    expect(onConfirmar).not.toHaveBeenCalled()
  })

  it('el foco entra al diálogo y Tab no se escapa (foco atrapado)', async () => {
    montar()
    const dialogo = screen.getByRole('dialog')
    expect(dialogo).toContainElement(document.activeElement)
    for (let i = 0; i < 5; i += 1) {
      await userEvent.tab()
      expect(dialogo).toContainElement(document.activeElement)
    }
    await userEvent.tab({ shift: true })
    expect(dialogo).toContainElement(document.activeElement)
  })

  it('la acción destructiva usa el estilo de peligro; la normal, el primario', () => {
    montar({ destructivo: true, textoConfirmar: 'Eliminar' })
    expect(screen.getByRole('button', { name: 'Eliminar' })).toHaveClass('ui-boton--peligro')
  })

  it('no destructivo: el botón de confirmar es primario', () => {
    montar({ textoConfirmar: 'Aceptar' })
    expect(screen.getByRole('button', { name: 'Aceptar' })).toHaveClass('ui-boton--primario')
  })
})

describe('useConfirmar', () => {
  function Pantalla({ alResolver }) {
    const confirmar = useConfirmar()
    return (
      <button
        onClick={async () => alResolver(await confirmar({ titulo: '¿Seguro?', mensaje: 'Detalle', textoConfirmar: 'Sí, borrar', destructivo: true }))}
      >
        Abrir
      </button>
    )
  }

  it('resuelve true al confirmar', async () => {
    const alResolver = vi.fn()
    render(<ConfirmarProvider><Pantalla alResolver={alResolver} /></ConfirmarProvider>)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }))
    expect(alResolver).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('resuelve false al cancelar o con Escape y devuelve el foco al botón que lo abrió', async () => {
    const alResolver = vi.fn()
    render(<ConfirmarProvider><Pantalla alResolver={alResolver} /></ConfirmarProvider>)
    const abrir = screen.getByRole('button', { name: 'Abrir' })
    await userEvent.click(abrir)
    await userEvent.keyboard('{Escape}')
    expect(alResolver).toHaveBeenCalledWith(false)
    expect(abrir).toHaveFocus()
  })
})
