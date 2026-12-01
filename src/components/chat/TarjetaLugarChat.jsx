import { Link } from 'react-router-dom'
import { lugaresData } from '../../utils/catalogos'
import { urlImagenLugar as urlImagen } from '../../utils/imagenes'
import { chatLugar } from '../../utils/textos'
import { LOCALIDADES } from '../../utils/localidades'
import Icono from '../ui/Icono'
import TickVerificado from '../ui/TickVerificado'
import '../../css/paginas/chat.css'

/**
 * Tarjeta de un lugar compartido en el hilo: disco con su logo o foto (o el ícono del tipo), nombre con el tick de
 * verificado, "{Tipo} · {Localidad}", el comentario opcional como texto plano (nunca enlazado) y "Ver lugar". Todo
 * el bloque lleva a `/lugar/{id}`. Con `lugar: null` (inactivo, sin verificar o borrado) muestra el reemplazo
 * neutro, sin imagen, nombre ni enlace. Mismas reglas de lado y borde que `TarjetaEventoChat`.
 */
function TarjetaLugarChat({ lugar, texto, propia = false }) {
  const lado = propia ? 'tarjeta-evento-chat--mia' : 'tarjeta-evento-chat--otra'

  if (!lugar) {
    return (
      <div className={`tarjeta-evento-chat ${lado} tarjeta-evento-chat--vacia`}>
        <Icono nombre="edificio" />
        <span>
          <span className="tarjeta-evento-chat__aviso">{chatLugar.noDisponible}</span>
          {texto && <span className="tarjeta-evento-chat__texto tarjeta-evento-chat__texto--vacia">{texto}</span>}
        </span>
      </div>
    )
  }

  const imagen = urlImagen(lugar.foto)
  const tipo = lugaresData.find((l) => l.tipoLugar === lugar.tipo)?.label
  const localidad = LOCALIDADES.find((l) => l.id === lugar.localidad)?.nombre ?? lugar.localidad
  return (
    <Link to={`/lugar/${lugar.id}`} className={`tarjeta-evento-chat tarjeta-contenido-chat ${lado}`}>
      <span className="tarjeta-contenido-chat__cabeza">
        <span className="tarjeta-contenido-chat__foto tarjeta-contenido-chat__foto--lugar">
          {imagen ? (
            <img src={imagen} alt="" draggable={false} />
          ) : (
            <span className="tarjeta-contenido-chat__icono">
              <Icono nombre={lugar.tipo ?? 'edificio'} />
            </span>
          )}
        </span>
        <span className="tarjeta-contenido-chat__datos">
          <b>
            {lugar.nombre}
            {lugar.verificado && <TickVerificado tamanio="sm" />}
          </b>
          <span>{[tipo, localidad].filter(Boolean).join(' · ')}</span>
        </span>
      </span>
      {texto && <span className="tarjeta-evento-chat__texto">{texto}</span>}
      <span className="tarjeta-evento-chat__ver">{chatLugar.ver}</span>
    </Link>
  )
}

export default TarjetaLugarChat
