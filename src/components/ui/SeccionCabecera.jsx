import { useId } from 'react'
import { Link } from 'react-router-dom'

/** Título de sección (h2, 800) con subtítulo opcional y enlace "Mostrar todo" solo si hay destino. */
function SeccionCabecera({ titulo, subtitulo, to, textoEnlace = 'Mostrar todo', id, acciones }) {
  const subId = useId()
  return (
    <div className="ui-seccion-cabecera">
      <div className="ui-seccion-cabecera__textos">
        <h2 id={id} aria-describedby={subtitulo ? subId : undefined}>{titulo}</h2>
        {subtitulo && <p id={subId} className="ui-seccion-cabecera__sub">{subtitulo}</p>}
      </div>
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
