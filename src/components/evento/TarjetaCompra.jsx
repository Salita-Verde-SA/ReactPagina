import AsistenciaEvento from '../social/AsistenciaEvento'
import BotonComprar from './BotonComprar'
import SelectorEntradas from './SelectorEntradas'

/** Tarjeta lateral fija del detalle en escritorio: entradas, cantidad, total, "Agregar al carrito" y "Asistiré". */
function TarjetaCompra({ evento, opciones, gratis, elegida, onElegir, cantidad, onCantidad, totalTexto, sinEntradas, onAgregar, tema }) {
  return (
    <section className="ui-entradas ui-tarjeta-compra" aria-labelledby="titulo-entradas">
      <h2 id="titulo-entradas">Entradas</h2>
      <SelectorEntradas opciones={opciones} gratis={gratis} elegida={elegida} onElegir={onElegir} cantidad={cantidad} onCantidad={onCantidad} />
      <div className="ui-entradas__pie">
        <p className="ui-entradas__total">
          <span>Total</span>
          <strong>{totalTexto}</strong>
        </p>
        <BotonComprar tema={tema} activo={!sinEntradas && Boolean(elegida)} deshabilitado={sinEntradas || !elegida} onClick={onAgregar} className="ui-entradas__cta">
          Agregar al carrito
        </BotonComprar>
        <AsistenciaEvento evento={evento} />
      </div>
    </section>
  )
}

export default TarjetaCompra
