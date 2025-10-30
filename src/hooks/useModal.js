import { useState, useCallback } from 'react';

export const useModal = () => {
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: null, // <-- AÑADIDO
  });

  // --- MODIFICADO: Añadido 'onConfirmCallback' ---
  const showModal = useCallback((title, message, type = 'info', onConfirmCallback = null) => {
    setModalState({ 
        isOpen: true, 
        title, 
        message, 
        type, 
        onConfirm: onConfirmCallback // <-- AÑADIDO
    });
  }, []);

  const hideModal = useCallback(() => {
    setModalState((prev) => ({ 
        ...prev, 
        isOpen: false, 
        onConfirm: null // <-- AÑADIDO (limpiar al cerrar)
    }));
  }, []);

  return {
    modalState,
    showModal,
    hideModal,
  };
};