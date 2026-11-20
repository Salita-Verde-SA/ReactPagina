import { describe, it, expect } from 'vitest'
import { useContext } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ModalContext, ModalProvider } from './ModalContext'

function Consumidor({ titulo = 'Aviso', mensaje = 'Hola mundo' }) {
  const { showModal, hideModal } = useContext(ModalContext)
  return (
    <>
      <button onClick={() => showModal(titulo, mensaje, 'success')}>abrir</button>
      <button onClick={hideModal}>cerrar-ctx</button>
    </>
  )
}

describe('ModalProvider', () => {
  it('expone showModal y hideModal', () => {
    let valor
    function Espia() {
      valor = useContext(ModalContext)
      return null
    }
    render(
      <ModalProvider>
        <Espia />
      </ModalProvider>
    )
    expect(typeof valor.showModal).toBe('function')
    expect(typeof valor.hideModal).toBe('function')
  })

  it('showModal muestra el modal con título y mensaje, y se puede cerrar', async () => {
    render(
      <ModalProvider>
        <Consumidor />
      </ModalProvider>
    )
    expect(screen.queryByText('Hola mundo')).not.toBeInTheDocument()
    await userEvent.click(screen.getByText('abrir'))
    expect(screen.getByText('Aviso')).toBeInTheDocument()
    expect(screen.getByText('Hola mundo')).toBeInTheDocument()
    await userEvent.click(screen.getByText('cerrar-ctx'))
    expect(screen.queryByText('Hola mundo')).not.toBeInTheDocument()
  })

  it('muestra el mensaje de la última llamada', async () => {
    render(
      <ModalProvider>
        <Consumidor titulo="Otro" mensaje="Segundo mensaje" />
      </ModalProvider>
    )
    await userEvent.click(screen.getByText('abrir'))
    expect(screen.getByText('Segundo mensaje')).toBeInTheDocument()
  })
})
