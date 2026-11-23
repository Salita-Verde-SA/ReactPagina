import '../../css/ui/talon.css'
import Icono from '../ui/Icono'
import Odometro from '../ui/Odometro'

/**
 * CTA con forma de talón: a la izquierda un resumen (línea pequeña y valor grande que rueda) y a la derecha la punta
 * con la acción, separadas por perforación con muescas. Es un único botón: su nombre accesible (`nombre`) describe la
 * acción completa y las partes visuales son decorativas. El foco se dibuja en un envoltorio sin máscara (la máscara
 * de las muescas lo recortaría). `confirmado` es el estado "recién agregado".
 */
function CtaTalon({ resumen, valor, accion, nombre, icono = 'carrito', deshabilitado = false, confirmado = false, vacio = false, onClick, className = '' }) {
  return (
    <span className={`ui-cta-talon__envoltorio ${className}`.trim()}>
      <button
        type="button"
        className="ui-cta-talon"
        aria-label={nombre}
        disabled={deshabilitado}
        data-confirmado={confirmado ? '' : undefined}
        data-vacio={vacio ? '' : undefined}
        onClick={onClick}
      >
        <span className="ui-cta-talon__resumen" aria-hidden="true">
          <span className="ui-cta-talon__cuantas">{resumen}</span>
          <span className="ui-cta-talon__total">
            <Odometro valor={valor} />
          </span>
        </span>
        <span className="ui-cta-talon__accion" aria-hidden="true">
          {icono && !confirmado && <Icono nombre={icono} tamanio={16} />}
          {accion}
        </span>
      </button>
    </span>
  )
}

export default CtaTalon
