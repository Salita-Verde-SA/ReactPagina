import { Link } from 'react-router-dom'
import Icono from './Icono'

/** Fila con relieve: toda la fila es un único enlace; el chevron es decorativo. */
function FilaAccion({ titulo, texto, to, etiquetaAccion, className = '' }) {
  return (
    <Link to={to} className={`ui-fila-accion ${className}`.trim()} aria-label={etiquetaAccion}>
      <span className="ui-fila-accion__texto">
        <strong>{titulo}</strong>
        {texto && <span>{texto}</span>}
      </span>
      <span className="ui-fila-accion__ir" aria-hidden="true">
        <Icono nombre="chevron" />
      </span>
    </Link>
  )
}

export default FilaAccion
