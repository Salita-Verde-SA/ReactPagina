import { useId } from 'react';
import { useDialogo } from '../hooks/useDialogo';
import Icono from './ui/Icono';
import '../css/shell/modal.css';

const ICONO_POR_TIPO = {
  success: ['ok', 'ui-modal__icono--ok'],
  error: ['error', 'ui-modal__icono--peligro'],
  danger: ['alerta', 'ui-modal__icono--peligro'],
  warning: ['alerta', 'ui-modal__icono--aviso'],
  confirm: ['info', ''],
  info: ['info', ''],
};

/** Modal de vidrio: diálogo accesible con foco atrapado, Escape para cerrar y foco devuelto al cerrar. */
function Modal({ isOpen, onClose, title, message, type = 'info', onConfirm }) {
  const idTitulo = useId();
  const idMensaje = useId();
  const dialogoRef = useDialogo(isOpen, onClose);

  if (!isOpen) {
    return null;
  }

  const [icono, claseIcono] = ICONO_POR_TIPO[type] ?? ICONO_POR_TIPO.info;

  // Cerrar y después ejecutar el callback (botón "Entendido" y X).
  const handleClose = () => {
    onClose();
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
  };

  const handleConfirm = () => {
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
    onClose();
  };

  // 'danger' y 'confirm' muestran dos botones.
  const hasConfirmButtons = type === 'danger' || type === 'confirm';

  return (
    <div className="ui-modal__fondo" onClick={handleClose}>
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? idTitulo : undefined}
        aria-describedby={idMensaje}
        className="ui-modal ui-vidrio"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="ui-circular ui-circular--sm ui-circular--plano ui-modal__cerrar" aria-label="Cerrar" onClick={handleClose}>
          <Icono nombre="cerrar" />
        </button>
        <div className="ui-modal__cabecera">
          <span className={`ui-modal__icono ${claseIcono}`.trim()}>
            <Icono nombre={icono} />
          </span>
          {title && <h2 id={idTitulo}>{title}</h2>}
        </div>
        <p id={idMensaje} className="ui-modal__mensaje">
          {message}
        </p>
        <div className="ui-modal__acciones">
          {hasConfirmButtons ? (
            <>
              <button type="button" className="ui-boton ui-boton--secundario" onClick={onClose}>
                Cancelar
              </button>
              <button type="button" className={`ui-boton ${type === 'danger' ? 'ui-boton--peligro' : 'ui-boton--primario'}`} onClick={handleConfirm}>
                Confirmar
              </button>
            </>
          ) : (
            <button type="button" className="ui-boton ui-boton--primario" onClick={handleClose}>
              Entendido
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default Modal;
