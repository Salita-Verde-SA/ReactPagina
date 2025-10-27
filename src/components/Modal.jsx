import React from 'react';
import '../css/components/Modal.css'; // Crearemos este archivo CSS

function Modal({ isOpen, onClose, title, message, type = 'info' }) {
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
      case 'info':
      default:
        return 'bi bi-info-circle-fill info';
    }
  };

  return (
    <div className="custom-modal-overlay" onClick={onClose}>
      <div className="custom-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="custom-modal-close-button" onClick={onClose}>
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
          <button className="custom-modal-confirm-button button primary" onClick={onClose}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}

export default Modal;