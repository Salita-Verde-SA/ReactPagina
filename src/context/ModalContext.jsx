import { createContext, useCallback, useContext } from 'react'
import { useModal } from '../hooks/useModal'
import Modal from '../components/Modal'
import { ToastContext } from '../components/feedback/Toast'

/** Contexto del modal global: `{ showModal(titulo, mensaje, tipo, onConfirm), hideModal() }`. */
// eslint-disable-next-line react-refresh/only-export-components
export const ModalContext = createContext(null)

/**
 * Provee el contexto y renderiza el modal compartido por todas las páginas.
 * Un `success` o `info` sin callback no necesita decisión de la persona: se muestra como aviso efímero (Toast).
 * Errores, advertencias, confirmaciones y mensajes con callback siguen siendo un diálogo.
 */
export function ModalProvider({ children }) {
  const { modalState, showModal: abrirModal, hideModal } = useModal()
  const toast = useContext(ToastContext)

  const showModal = useCallback(
    (titulo, mensaje, tipo = 'info', alConfirmar = null) => {
      if (toast && !alConfirmar && (tipo === 'success' || tipo === 'info')) {
        toast.avisar({ tipo: tipo === 'success' ? 'exito' : 'info', texto: mensaje })
        return
      }
      abrirModal(titulo, mensaje, tipo, alConfirmar)
    },
    [toast, abrirModal]
  )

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
