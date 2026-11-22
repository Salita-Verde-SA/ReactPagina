import AsistenciaEvento from '../social/AsistenciaEvento'
import BotonComprar from './BotonComprar'

/**
 * Barra fija de vidrio de acciones del evento (< 1024 px), encima de la barra inferior del shell: "Asistiré"
 * (secundario) y el único botón primario "Agregar · $total" (o "Gratis" / "Sin entradas" deshabilitado).
 */
function BarraAccionEvento({ evento, totalTexto, sinEntradas = false, onAgregar, tema, sinBarraInferior = false }) {
  return (
    <div className={`ui-barra-evento${sinBarraInferior ? ' ui-barra-evento--abajo' : ''}`} role="region" aria-label="Acciones del evento">
      <AsistenciaEvento evento={evento} />
      {sinEntradas ? (
        <BotonComprar tema={tema} activo={false} deshabilitado className="ui-barra-evento__cta">
          Sin entradas
        </BotonComprar>
      ) : (
        <BotonComprar
          tema={tema}
          activo
          onClick={onAgregar}
          className="ui-barra-evento__cta"
          nombre={`Agregar al carrito · ${totalTexto}`}
        >
          <span aria-hidden="true">Agregar · {totalTexto}</span>
        </BotonComprar>
      )}
    </div>
  )
}

export default BarraAccionEvento
