import { formatearPrecio } from '../../utils/entradas'
import Cantidad from '../ui/Cantidad'

const MAX_ENTRADAS = 10

/** Tipos de entrada como filas seleccionables (`aria-pressed`) y la cantidad. Sin botón de compra propio. */
function SelectorEntradas({ opciones, gratis, elegida, onElegir, cantidad, onCantidad }) {
  return (
    <>
      <div className="ui-entradas__tipos">
        {opciones.map((ticket) => (
          <button
            key={ticket.nombre}
            type="button"
            className="ui-entrada"
            aria-pressed={elegida === ticket.nombre}
            onClick={() => onElegir(ticket.nombre)}
          >
            <span className="ui-entrada__nombre">{ticket.nombre}</span>
            <span className="ui-entrada__precio">{gratis ? 'Gratis' : formatearPrecio(ticket.precio)}</span>
          </button>
        ))}
      </div>
      <div className="ui-entradas__cantidad">
        <span>Cantidad</span>
        <Cantidad valor={cantidad} min={1} max={MAX_ENTRADAS} onCambio={onCantidad} etiqueta="entradas" />
      </div>
    </>
  )
}

export default SelectorEntradas
