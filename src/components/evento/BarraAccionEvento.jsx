import AsistenciaEvento from '../social/AsistenciaEvento'
import BotonComprar from './BotonComprar'

/**
 * Barra fija de vidrio de acciones del evento (< 1024 px), encima de la barra inferior del shell: "Asistiré"
 * (secundario, columna fija de 104 px) y el único primario, el CTA talón con la cantidad y el total elegidos.
 * `cta` son las props del `CtaTalon` (`estadoCta`).
 */
function BarraAccionEvento({ evento, cta, tema, sinBarraInferior = false }) {
  return (
    <div className={`ui-barra-evento${sinBarraInferior ? ' ui-barra-evento--abajo' : ''}`} role="region" aria-label="Acciones del evento">
      <AsistenciaEvento evento={evento} />
      <BotonComprar tema={tema} {...cta} />
    </div>
  )
}

export default BarraAccionEvento
