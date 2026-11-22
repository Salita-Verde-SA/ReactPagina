import { Link } from 'react-router-dom'
import { urlPortada } from '../utils/imagenes'
import { fechaCorta } from '../utils/fechasUi'
import AmigosAsistiran from './AmigosAsistiran'
import ChipFecha from './ui/ChipFecha'
import Icono from './ui/Icono'

/**
 * Tarjeta de un evento (publicación de la API). Variantes de presentación:
 * - `bloque` (por defecto): foto plana cuadrada con chip de fecha, título y lugar (grillas y bloques 2x2).
 * - `horizontal`: foto de 64px + texto, para carruseles.
 * - `motivos`: hasta 2 chips "por qué te lo recomendamos" (solo variante horizontal).
 * El enlace y los datos son los mismos en ambas.
 */
function MotivosRecomendacion({ motivos }) {
  const visibles = (motivos ?? []).filter((m) => m?.texto).slice(0, 2)
  if (visibles.length === 0) return null
  return (
    <ul className="ui-evento__motivos" aria-label="Por qué te lo recomendamos">
      {visibles.map((m) => (
        <li key={m.codigo ?? m.texto}>{m.texto}</li>
      ))}
    </ul>
  )
}

function EventoCard({ evento, amigos, cantidadAmigos, motivos, variante = 'bloque' }) {
  const portada = urlPortada(evento)
  const conLikes = evento.likes !== undefined && evento.likes !== null

  if (variante === 'horizontal') {
    const meta = [fechaCorta(evento.fechaEvento), evento.lugarNombre].filter(Boolean).join(' · ')
    return (
      <Link to={`/evento/${evento.id}`} className="ui-evento ui-evento--horizontal ui-tarjeta">
        <img src={portada} alt="" />
        <div>
          <h3>{evento.titulo}</h3>
          {meta && <p className="ui-evento__meta">{meta}</p>}
          {amigos && amigos.length > 0 && <AmigosAsistiran amigos={amigos} total={cantidadAmigos} />}
          <MotivosRecomendacion motivos={motivos} />
        </div>
      </Link>
    )
  }

  return (
    <Link to={`/evento/${evento.id}`} className="ui-evento ui-evento--bloque">
      <div className="ui-evento__foto">
        <img src={portada} alt="" />
        <ChipFecha fecha={evento.fechaEvento} />
      </div>
      <h3>{evento.titulo}</h3>
      {(evento.lugarNombre || conLikes) && (
        <p className="ui-evento__meta">
          {evento.lugarNombre && <span>{evento.lugarNombre}</span>}
          {conLikes && (
            <span className="ui-evento__likes">
              <Icono nombre="corazon" /> {evento.likes}
            </span>
          )}
        </p>
      )}
      {amigos && amigos.length > 0 && <AmigosAsistiran amigos={amigos} total={cantidadAmigos} />}
    </Link>
  )
}

export default EventoCard
