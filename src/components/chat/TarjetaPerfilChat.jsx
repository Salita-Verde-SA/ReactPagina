import { Link } from 'react-router-dom'
import { chatPerfil } from '../../utils/textos'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import Avatar from '../ui/Avatar'
import Icono from '../ui/Icono'
import Insignia from '../ui/Insignia'
import TickVerificado from '../ui/TickVerificado'
import '../../css/paginas/chat.css'

/**
 * Tarjeta de un perfil compartido en el hilo: avatar, nombre con el tick de verificado, `@username`, la insignia
 * "Cuenta privada" si corresponde, el comentario opcional como texto plano y "Ver perfil". Todo el bloque lleva a
 * `/perfil/{username}`. El servidor la resuelve por lector: con `perfil: null` (inactivo o con bloqueo) muestra el
 * reemplazo neutro, sin avatar, nombre ni enlace. Mismas reglas de lado y borde que `TarjetaEventoChat`.
 */
function TarjetaPerfilChat({ perfil, texto, propia = false }) {
  const lado = propia ? 'tarjeta-evento-chat--mia' : 'tarjeta-evento-chat--otra'

  if (!perfil) {
    return (
      <div className={`tarjeta-evento-chat ${lado} tarjeta-evento-chat--vacia`}>
        <Icono nombre="usuario" />
        <span>
          <span className="tarjeta-evento-chat__aviso">{chatPerfil.noDisponible}</span>
          {texto && <span className="tarjeta-evento-chat__texto tarjeta-evento-chat__texto--vacia">{texto}</span>}
        </span>
      </div>
    )
  }

  const nombre = nombreVisible(perfil)
  return (
    <Link to={`/perfil/${perfil.username}`} className={`tarjeta-evento-chat tarjeta-contenido-chat ${lado}`}>
      <span className="tarjeta-contenido-chat__cabeza">
        <Avatar src={urlFotoUsuario(perfil)} nombre={nombre} tamanio="md" />
        <span className="tarjeta-contenido-chat__datos">
          <b>
            {nombre}
            {perfil.verificado === true && <TickVerificado tamanio="sm" />}
          </b>
          <span>@{perfil.username}</span>
          {perfil.privada && <Insignia className="tarjeta-contenido-chat__insignia">{chatPerfil.privada}</Insignia>}
        </span>
      </span>
      {texto && <span className="tarjeta-evento-chat__texto">{texto}</span>}
      <span className="tarjeta-evento-chat__ver">{chatPerfil.ver}</span>
    </Link>
  )
}

export default TarjetaPerfilChat
