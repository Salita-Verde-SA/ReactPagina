import AsistenciaEvento from '../social/AsistenciaEvento'
import BotonComprar from './BotonComprar'
import SelectorEntradas from './SelectorEntradas'

/** Tarjeta lateral fija del detalle en escritorio: talones de entradas, CTA talón con el total y "Asistiré". */
function TarjetaCompra({ evento, opciones, gratis, cantidades, onCambiar, cta, tema }) {
  return (
    <section className="ui-entradas ui-tarjeta-compra" aria-labelledby="titulo-entradas">
      <h2 id="titulo-entradas">Entradas</h2>
      <SelectorEntradas opciones={opciones} gratis={gratis} cantidades={cantidades} onCambiar={onCambiar} />
      <div className="ui-entradas__pie">
        <BotonComprar tema={tema} {...cta} />
        <AsistenciaEvento evento={evento} />
      </div>
    </section>
  )
}

export default TarjetaCompra
