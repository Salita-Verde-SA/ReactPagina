import { Link } from 'react-router-dom'
import Icono from './Icono'

/**
 * Cabecera de página interna: enlace de vuelta (solo si hay `volverA`), `h1` 800, subtítulo opcional y
 * zona de acciones. Cada página tiene un único `h1`.
 */
function CabeceraPagina({ titulo, subtitulo, volverA, volverTexto = 'Volver', acciones, className = '' }) {
  return (
    <header className={`ui-cabecera-pagina ${className}`.trim()}>
      {volverA && (
        <Link to={volverA} className="ui-cabecera-pagina__volver">
          <Icono nombre="volver" />
          <span>{volverTexto}</span>
        </Link>
      )}
      <div className="ui-cabecera-pagina__fila">
        <div className="ui-cabecera-pagina__textos">
          <h1>{titulo}</h1>
          {subtitulo && <p className="ui-cabecera-pagina__sub">{subtitulo}</p>}
        </div>
        {acciones && <div className="ui-cabecera-pagina__acciones">{acciones}</div>}
      </div>
    </header>
  )
}

export default CabeceraPagina
