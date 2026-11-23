import { Link } from 'react-router-dom'
import { chatEvento } from '../../utils/textos'
import { urlPortada } from '../../utils/imagenes'
import Icono from '../ui/Icono'
import '../../css/paginas/chat.css'

const corto = (fecha, opciones) => new Intl.DateTimeFormat('es-AR', opciones).format(fecha).replace('.', '')

/** "sáb 28 nov" o `null` si la fecha no es válida. */
function chipFecha(fechaIso) {
  const fecha = fechaIso ? new Date(fechaIso) : null
  if (!fecha || Number.isNaN(fecha.getTime())) return null
  return `${corto(fecha, { weekday: 'short' })} ${fecha.getDate()} ${corto(fecha, { month: 'short' })}`
}

function yaPaso(fechaIso, ahora) {
  const fecha = fechaIso ? new Date(fechaIso) : null
  return Boolean(fecha) && !Number.isNaN(fecha.getTime()) && fecha < ahora
}

/**
 * Tarjeta de un evento compartido en el hilo: foto 16:10 con la fecha en un chip de vidrio, título, "{hora} en
 * {lugar}", el comentario opcional como texto plano (nunca enlazado) y "Ver evento". Todo el bloque lleva a
 * `/evento/{id}`. Un evento que ya pasó dice "Ya pasó" y no se abre. Con `evento: null` (oculto o borrado) muestra el
 * reemplazo neutro, sin foto, título ni enlace.
 */
function TarjetaEventoChat({ evento, texto, propia = false, ahora = new Date() }) {
  const lado = propia ? 'tarjeta-evento-chat--mia' : 'tarjeta-evento-chat--otra'

  if (!evento) {
    return (
      <div className={`tarjeta-evento-chat ${lado} tarjeta-evento-chat--vacia`}>
        <Icono nombre="asistire" />
        <span>
          <span className="tarjeta-evento-chat__aviso">{chatEvento.noDisponible}</span>
          {texto && <span className="tarjeta-evento-chat__texto tarjeta-evento-chat__texto--vacia">{texto}</span>}
        </span>
      </div>
    )
  }

  const pasado = yaPaso(evento.fechaEvento, ahora)
  const detalle = [evento.horaEvento, evento.lugarNombre && `en ${evento.lugarNombre}`].filter(Boolean).join(' ')
  const fecha = chipFecha(evento.fechaEvento)
  const clases = `tarjeta-evento-chat ${lado}${pasado ? ' tarjeta-evento-chat--pasado' : ''}`
  const contenido = (
    <>
      <span className="tarjeta-evento-chat__foto">
        <img src={urlPortada({ id: evento.id, imagenPortada: evento.portada })} alt="" draggable={false} />
        {fecha && <span className="tarjeta-evento-chat__fecha">{fecha}</span>}
      </span>
      <span className="tarjeta-evento-chat__info">
        <b>{evento.titulo}</b>
        {detalle && <span>{detalle}</span>}
      </span>
      {texto && <span className="tarjeta-evento-chat__texto">{texto}</span>}
      <span className={`tarjeta-evento-chat__ver${pasado ? ' tarjeta-evento-chat__ver--pasado' : ''}`}>
        {pasado ? chatEvento.pasado : chatEvento.ver}
      </span>
    </>
  )

  if (pasado) return <div className={clases}>{contenido}</div>
  return (
    <Link to={`/evento/${evento.id}`} className={clases}>
      {contenido}
    </Link>
  )
}

export default TarjetaEventoChat
