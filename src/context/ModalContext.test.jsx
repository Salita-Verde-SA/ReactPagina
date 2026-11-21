import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useContext } from 'react'
import { ModalContext, ModalProvider } from './ModalContext'
import { ToastProvider } from '../components/feedback/Toast'

function Disparador({ args }) {
  const { showModal } = useContext(ModalContext)
  return <button onClick={() => showModal(...args)}>Disparar</button>
}

function montar(args, { conToast = true } = {}) {
  const arbol = (
    <ModalProvider>
      <Disparador args={args} />
    </ModalProvider>
  )
  return render(conToast ? <ToastProvider>{arbol}</ToastProvider> : arbol)
}

describe('ModalProvider: avisos no bloqueantes y diálogos', () => {
  it('un éxito sin callback se muestra como aviso efímero, sin diálogo', async () => {
    montar(['Perfil actualizado', 'Tus cambios se guardaron.', 'success'])
    await userEvent.click(screen.getByRole('button', { name: 'Disparar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Tus cambios se guardaron.')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('una información sin callback también es un aviso', async () => {
    montar(['Enlace copiado', 'Copiamos el enlace del perfil.', 'info'])
    await userEvent.click(screen.getByRole('button', { name: 'Disparar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Copiamos el enlace del perfil.')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('un error abre el diálogo con título y mensaje', async () => {
    montar(['No se pudo guardar', 'Probá de nuevo en un rato.', 'error'])
    await userEvent.click(screen.getByRole('button', { name: 'Disparar' }))
    expect(screen.getByRole('dialog', { name: 'No se pudo guardar' })).toBeInTheDocument()
  })

  it('un éxito con callback (navegación posterior) conserva el diálogo', async () => {
    const alAceptar = vi.fn()
    montar(['Evento creado', 'Listo.', 'success', alAceptar])
    await userEvent.click(screen.getByRole('button', { name: 'Disparar' }))
    expect(screen.getByRole('dialog', { name: 'Evento creado' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Entendido' }))
    expect(alAceptar).toHaveBeenCalledTimes(1)
  })

  it('una confirmación peligrosa sigue siendo un diálogo con dos acciones', async () => {
    montar(['Confirmar eliminación', '¿Eliminar?', 'danger', () => {}])
    await userEvent.click(screen.getByRole('button', { name: 'Disparar' }))
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar' })).toHaveClass('ui-boton--peligro')
  })

  it('sin proveedor de avisos un éxito cae al diálogo', async () => {
    montar(['Hecho', 'Todo bien.', 'success'], { conToast: false })
    await userEvent.click(screen.getByRole('button', { name: 'Disparar' }))
    expect(screen.getByRole('dialog', { name: 'Hecho' })).toBeInTheDocument()
  })
})
