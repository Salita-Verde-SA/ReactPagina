import { createContext } from 'react'
import { useModal } from '../hooks/useModal'
import Modal from '../components/Modal'

/** Contexto del modal global: `{ showModal(titulo, mensaje, tipo, onConfirm), hideModal() }`. */
// eslint-disable-next-line react-refresh/only-export-components
export const ModalContext = createContext(null)

/** Provee el contexto y renderiza el modal compartido por todas las páginas. */
export function ModalProvider({ children }) {
  const { modalState, showModal, hideModal } = useModal()

  return (
    <ModalContext.Provider value={{ showModal, hideModal }}>
      {children}
      <Modal
        isOpen={modalState.isOpen}
        onClose={hideModal}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
        onConfirm={modalState.onConfirm}
      />
    </ModalContext.Provider>
  )
}
