import { Link } from 'react-router-dom'
import { urlPortada, formatearFechaEvento } from '../utils/imagenes'
import AmigosAsistiran from './AmigosAsistiran'

/** Tarjeta de un evento (publicación de la API). Conserva las clases usadas por los carruseles y grillas del inicio. */
function EventoCard({ evento, amigos }) {
  return (
    <Link to={`/evento/${evento.id}`} className="tarjeta-recomendado">
      <img src={urlPortada(evento)} className="foto-event" alt={evento.titulo} />
      <div className="informacion">
        <p>
          {evento.titulo}
          <br />
          {formatearFechaEvento(evento.fechaEvento)}
        </p>
      </div>
      {amigos && amigos.length > 0 && <AmigosAsistiran amigos={amigos} />}
      {evento.likes !== undefined && evento.likes !== null && (
        <div className="Contador-de-likes">
          <h5>
            <i className="bi bi-heart-fill"></i> {evento.likes}
          </h5>
        </div>
      )}
    </Link>
  )
}

export default EventoCard
