import Icono from './Icono'
import { estadoPaso } from '../../utils/pasos'

/**
 * Pasos de un proceso (carrito, registro de administrador). `pasos`: textos o `{ etiqueta }`.
 * El actual lleva `aria-current="step"`; los anteriores se anuncian como completados.
 */
function Pasos({ pasos, actual, className = '' }) {
  return (
    <ol className={`ui-pasos ${className}`.trim()}>
      {pasos.map((paso, i) => {
        const estado = estadoPaso(i, actual)
        const etiqueta = typeof paso === 'string' ? paso : paso.etiqueta
        return (
          <li
            key={etiqueta}
            className={`ui-pasos__item ui-pasos__item--${estado}`}
            aria-current={estado === 'actual' ? 'step' : undefined}
          >
            <span className="ui-pasos__marca" aria-hidden="true">
              {estado === 'completado' ? <Icono nombre="check" /> : i + 1}
            </span>
            <span className="ui-pasos__etiqueta">{etiqueta}</span>
            {estado === 'completado' && <span className="solo-lectores"> (completado)</span>}
          </li>
        )
      })}
    </ol>
  )
}

export default Pasos
