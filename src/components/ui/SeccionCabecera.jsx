import { Link } from 'react-router-dom'

/** Título de sección (h2, 800) con enlace "Mostrar todo" solo si hay destino. */
function SeccionCabecera({ titulo, to, textoEnlace = 'Mostrar todo', id, acciones }) {
  return (
    <div className="ui-seccion-cabecera">
      <h2 id={id}>{titulo}</h2>
      {(acciones || to) && (
        <div className="ui-seccion-cabecera__acciones">
          {acciones}
          {to && <Link to={to}>{textoEnlace}</Link>}
        </div>
      )}
    </div>
  )
}

export default SeccionCabecera
