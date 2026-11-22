import { Link } from 'react-router-dom'
import { formatearPrecio } from '../../utils/entradas'
import ChipFecha from './ChipFecha'

const POR_DEFECTO = 5

/** Texto de precio de la fila: "Gratis", "Desde $ 6.000" o nada si el evento no trae precio. */
function textoPrecio(evento) {
  const valor = evento.precioMinimo
  if (valor === undefined || valor === null || valor === '') return ''
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return ''
  return numero === 0 ? 'Gratis' : `Desde ${formatearPrecio(numero)}`
}

/**
 * Agenda compacta: lista de filas enlazadas al evento con fecha, título, hora y precio. En escritorio el CSS la
 * reparte en dos columnas; `maximo` recorta (5 en celular, 6 en dos columnas).
 */
function AgendaEventos({ eventos, maximo = POR_DEFECTO }) {
  const visibles = (eventos ?? []).slice(0, maximo)
  if (visibles.length === 0) return null
  return (
    <ul className="ui-agenda">
      {visibles.map((evento) => {
        const precio = textoPrecio(evento)
        return (
          <li key={evento.id}>
            <Link to={`/evento/${evento.id}`} className="ui-agenda__fila">
              <ChipFecha fecha={evento.fechaEvento} />
              <span className="ui-agenda__texto">
                <span className="ui-agenda__titulo">{evento.titulo}</span>
                {evento.horaEvento && <span className="ui-agenda__hora">{evento.horaEvento} h</span>}
              </span>
              {precio && <span className="ui-agenda__precio">{precio}</span>}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default AgendaEventos
