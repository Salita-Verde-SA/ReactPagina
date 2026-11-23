import { formatearPrecio } from '../../utils/entradas'
import Icono from '../ui/Icono'
import Talon from '../ui/Talon'

export const MAX_ENTRADAS = 10

/**
 * Tipos de entrada como talones con troquel: "Sumar" cuando la cantidad es 0 y un contador (− n +) cuando es
 * mayor. Se pueden combinar varios tipos; `cantidades` es `{[nombre]: n}` y `onCambiar(nombre, n)` pide el cambio.
 */
function SelectorEntradas({ opciones, gratis, cantidades, onCambiar }) {
  return (
    <div className="ui-talones">
      {opciones.map((ticket) => {
        const cantidad = cantidades?.[ticket.nombre] ?? 0
        const elegido = cantidad > 0
        const precio = gratis ? 'Gratis' : formatearPrecio(ticket.precio)
        return (
          <Talon key={ticket.nombre} role="group" aria-label={ticket.nombre} elegido={elegido}>
            <div className="ui-talon__cuerpo">
              <span className="ui-talon__nombre">{ticket.nombre}</span>
              <span className="ui-talon__precio">{precio}</span>
              {elegido && !gratis && <span className="ui-talon__sub">{`${cantidad} × ${precio}`}</span>}
            </div>
            <div className="ui-talon__troquel">
              {elegido ? (
                <div className="ui-paso">
                  <button type="button" aria-label={`Quitar una ${ticket.nombre}`} onClick={() => onCambiar(ticket.nombre, cantidad - 1)}>
                    <Icono nombre="menos" tamanio={16} />
                  </button>
                  <output aria-live="polite">{cantidad}</output>
                  <button
                    type="button"
                    aria-label={`Sumar una ${ticket.nombre}`}
                    disabled={cantidad >= MAX_ENTRADAS}
                    onClick={() => onCambiar(ticket.nombre, cantidad + 1)}
                  >
                    <Icono nombre="mas" tamanio={16} />
                  </button>
                </div>
              ) : (
                <button type="button" className="ui-sumar" aria-label={`Sumar una ${ticket.nombre}`} onClick={() => onCambiar(ticket.nombre, 1)}>
                  <Icono nombre="mas" tamanio={16} />
                  Sumar
                </button>
              )}
            </div>
          </Talon>
        )
      })}
    </div>
  )
}

export default SelectorEntradas
