import { useId } from 'react'
import { useDialogo } from '../../hooks/useDialogo'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Icono from '../ui/Icono'
import '../../css/shell/modal.css'

/**
 * Diálogo de confirmación (misma capa de vidrio que `Modal`): foco atrapado, Escape cancela, foco devuelto al cerrar.
 * `destructivo` pinta la acción de confirmar con el estilo de peligro.
 */
function DialogoConfirmacion({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  destructivo = false,
  onConfirmar,
  onCancelar,
}) {
  const idTitulo = useId()
  const idMensaje = useId()
  const dialogoRef = useDialogo(abierto, onCancelar)
  if (!abierto) return null

  return (
    <div className="ui-modal__fondo" onClick={onCancelar}>
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={mensaje ? idMensaje : undefined}
        className="ui-modal ui-vidrio"
        onClick={(e) => e.stopPropagation()}
      >
        <BotonCircular etiqueta="Cerrar" icono="cerrar" tamanio="sm" className="ui-circular--plano ui-modal__cerrar" onClick={onCancelar} />
        <div className="ui-modal__cabecera">
          <span className={`ui-modal__icono ${destructivo ? 'ui-modal__icono--peligro' : ''}`.trim()}>
            <Icono nombre={destructivo ? 'alerta' : 'info'} />
          </span>
          <h2 id={idTitulo}>{titulo}</h2>
        </div>
        {mensaje && (
          <p id={idMensaje} className="ui-modal__mensaje">
            {mensaje}
          </p>
        )}
        <div className="ui-modal__acciones">
          <Boton variante="secundario" onClick={onCancelar}>
            {textoCancelar}
          </Boton>
          <Boton variante={destructivo ? 'peligro' : 'primario'} onClick={onConfirmar}>
            {textoConfirmar}
          </Boton>
        </div>
      </div>
    </div>
  )
}

export default DialogoConfirmacion
