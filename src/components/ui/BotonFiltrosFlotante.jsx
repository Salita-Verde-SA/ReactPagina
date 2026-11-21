import { contarFiltrosActivos } from '../../utils/fechasFiltro'
import Icono from './Icono'

/**
 * Botón flotante "Filtros" (solo móvil, < 768 px): esquina inferior derecha, abre la hoja de filtros.
 * Muestra la cantidad de filtros activos y se oculta mientras la hoja está abierta.
 */
function BotonFiltrosFlotante({ filtros, abierta, onAbrir }) {
  const activos = contarFiltrosActivos(filtros)
  const etiqueta = activos > 0 ? `Filtros, ${activos} ${activos === 1 ? 'activo' : 'activos'}` : 'Filtros'

  return (
    <button
      type="button"
      className={`ui-fab${abierta ? ' ui-fab--oculto' : ''}`}
      aria-label={etiqueta}
      aria-expanded={abierta}
      aria-haspopup="dialog"
      aria-hidden={abierta || undefined}
      tabIndex={abierta ? -1 : undefined}
      onClick={onAbrir}
    >
      <Icono nombre="filtros" />
      {activos > 0 && (
        <span className="ui-fab__contador" aria-hidden="true">
          {activos}
        </span>
      )}
    </button>
  )
}

export default BotonFiltrosFlotante
