import { useEffect, useId, useRef } from 'react';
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

const FOCALIZABLES = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Modal de vidrio: diálogo accesible con foco atrapado, Escape para cerrar y foco devuelto al cerrar. */
function Modal({ isOpen, onClose, title, message, type = 'info', onConfirm }) {
  const dialogoRef = useRef(null);
  const idTitulo = useId();
  const idMensaje = useId();
  const alCerrarRef = useRef(onClose);
  alCerrarRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const previo = document.activeElement;
    const dialogo = dialogoRef.current;
    dialogo?.querySelector(FOCALIZABLES)?.focus();

    const alTeclear = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        alCerrarRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogo) return;
      const elementos = [...dialogo.querySelectorAll(FOCALIZABLES)];
      if (elementos.length === 0) return;
      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      if (previo && typeof previo.focus === 'function') previo.focus();
    };
  }, [isOpen]);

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
