import React from 'react';
import '../css/components/Modal.css'; // Crearemos este archivo CSS

// --- MODIFICADO: Recibe 'onConfirm' desde modalState ---
function Modal({ isOpen, onClose, title, message, type = 'info', onConfirm }) {
  if (!isOpen) {
    return null;
  }

  const getIconClass = () => {
    switch (type) {
      case 'success':
        return 'bi bi-check-circle-fill success';
      case 'error':
        return 'bi bi-x-octagon-fill error';
      case 'warning':
        return 'bi bi-exclamation-triangle-fill warning';
      // --- MODIFICADO: 'danger' y 'confirm' usan íconos de 'warning' o 'error' ---
      case 'danger':
        return 'bi bi-exclamation-triangle-fill error'; // Icono rojo para peligro
      case 'confirm':
        return 'bi bi-question-circle-fill info'; // Icono azul para confirmar
      case 'info':
      default:
        return 'bi bi-info-circle-fill info';
    }
  };

  // --- MODIFICADO: Manejador que ejecuta el callback Y cierra el modal ---
  const handleClose = () => {
    onClose(); // Cierra el modal primero
    if (typeof onConfirm === 'function') {
      onConfirm(); // Ejecuta el callback después de cerrar
    }
  };

  const handleConfirm = () => {
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
    onClose();
  };

  // --- NUEVO: Tipos que muestran dos botones ---
  const hasConfirmButtons = type === 'danger' || type === 'confirm';

  return (
    <div className="custom-modal-overlay" onClick={handleClose}>
      <div className="custom-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="custom-modal-close-button" onClick={handleClose}>
          <i className="bi bi-x-lg"></i>
        </button>
        <div className="custom-modal-header">
          <i className={`custom-modal-icon ${getIconClass()}`}></i>
          {title && <h2 className="custom-modal-title">{title}</h2>}
        </div>
        <div className="custom-modal-body">
          <p>{message}</p>
        </div>
        <div className="custom-modal-footer">
          {/* --- LÓGICA DE BOTONES MODIFICADA --- */}
          {hasConfirmButtons ? (
            <>
              <button className="custom-modal-cancel-button button secondary" onClick={onClose}>
                Cancelar
              </button>
              <button 
                className={`custom-modal-confirm-button button ${type === 'danger' ? 'danger' : 'primary'}`} 
                onClick={handleConfirm}
              >
                Confirmar
              </button>
            </>
          ) : (
            <button className="custom-modal-confirm-button button primary" onClick={handleClose}>
              Entendido
            </button>
          )}
          {/* --- FIN LÓGICA MODIFICADA --- */}
        </div>
      </div>
    </div>
  );
}

export default Modal;