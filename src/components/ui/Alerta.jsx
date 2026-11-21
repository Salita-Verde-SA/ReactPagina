import Icono from './Icono'
import Boton from './Boton'

const ICONO_POR_VARIANTE = { info: 'info', exito: 'ok', advertencia: 'alerta', error: 'error' }

/**
 * Mensaje en línea dentro de la página. Variantes: info | exito | advertencia | error.
 * El error se anuncia (`role="alert"`); el resto como estado (`role="status"`).
 * `accion`: `{ texto, onClick }` opcional.
 */
function Alerta({ variante = 'info', titulo, accion, className = '', children }) {
  const icono = ICONO_POR_VARIANTE[variante] ?? ICONO_POR_VARIANTE.info
  return (
    <div role={variante === 'error' ? 'alert' : 'status'} className={`ui-alerta ui-alerta--${variante} ${className}`.trim()}>
      <Icono nombre={icono} />
      <div className="ui-alerta__cuerpo">
        {titulo && <strong>{titulo}</strong>}
        <p>{children}</p>
      </div>
      {accion && (
        <Boton variante="secundario" onClick={accion.onClick}>
          {accion.texto}
        </Boton>
      )}
    </div>
  )
}

export default Alerta
