import { useOcultarAlScroll } from '../../hooks/useOcultarAlScroll'
import { lugaresData } from '../../utils/catalogos'
import { contarFiltrosActivos } from '../../utils/fechasFiltro'
import Chip from './Chip'
import Icono from './Icono'

/**
 * Fila única de chips bajo el header (móvil y tablet): botón "Filtros" con contador, accesos "Hoy" y
 * "Este finde" y las categorías. Vidrio oscuro con desenfoque, desplazable sin barra visible; se oculta
 * al bajar el scroll y reaparece al subir (sin mover el contenido).
 */
function BarraFiltrosMovil({ filtros, abierta, onAbrir, rangoActivo, onRango, selectedLugar, onLugar }) {
  const oculta = useOcultarAlScroll()
  const activos = contarFiltrosActivos(filtros)

  return (
    <div className={`ui-filtros-chips${oculta ? ' ui-filtros-chips--oculta' : ''}`}>
      <div className="ui-filtros-chips__fila">
        <button type="button" className="ui-chip-cat ui-chip-cat--filtros" aria-expanded={abierta} aria-haspopup="dialog" onClick={onAbrir}>
          <Icono nombre="filtros" />
          Filtros
          {activos > 0 && (
            <span className="ui-chip-cat__contador" aria-label={`, ${activos} ${activos === 1 ? 'activo' : 'activos'}`}>
              {activos}
            </span>
          )}
        </button>
        <Chip etiqueta="Hoy" activo={rangoActivo === 'hoy'} onClick={() => onRango('hoy')} />
        <Chip etiqueta="Este finde" activo={rangoActivo === 'finde'} onClick={() => onRango('finde')} />
        <div className="ui-filtros-chips__categorias" role="group" aria-label="Filtrar por tipo de lugar">
          {lugaresData.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ui-chip-cat"
              aria-pressed={selectedLugar === item.id}
              onClick={() => onLugar(item.id)}
            >
              <Icono nombre={item.tipoLugar} />
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default BarraFiltrosMovil
