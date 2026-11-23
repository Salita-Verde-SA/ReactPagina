import { Link } from 'react-router-dom'
import Avatar from '../ui/Avatar'
import NombreUsuario from '../ui/NombreUsuario'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import { esEventoCompartido, fechaLista, textoContador, vistaPreviaLista } from '../../utils/chat'
import Icono from '../ui/Icono'
import '../../css/paginas/chat.css'

/** Lista de conversaciones: tarjeta del otro (con presencia si el servidor la entrega), vista previa y no leídos. */
function ListaConversaciones({ conversaciones, usuarioId, activaId }) {
  return (
    <ul className="chat-lista">
      {conversaciones.map((c) => {
        const nombre = nombreVisible(c.usuario)
        const activa = c.id === activaId
        return (
          <li key={c.id}>
            <Link
              to={`/mensajes/${c.id}`}
              data-conversacion={c.id}
              className={`chat-lista__fila${activa ? ' chat-lista__fila--activa' : ''}${c.noLeidos > 0 ? ' chat-lista__fila--nueva' : ''}`}
              aria-current={activa ? 'page' : undefined}
            >
              <Avatar src={urlFotoUsuario(c.usuario)} nombre={nombre} estado={c.usuario.estadoActividad} />
              <span className="chat-lista__textos">
                <span className="chat-lista__nombre">
                  <NombreUsuario verificado={c.usuario.verificado === true}>{nombre}</NombreUsuario>
                </span>
                <span className="chat-lista__previa">
                  {esEventoCompartido(c.ultimoMensaje) && <Icono nombre="asistire" tamanio={14} />}
                  {vistaPreviaLista(c.ultimoMensaje, usuarioId)}
                </span>
              </span>
              <span className="chat-lista__meta">
                <span className="chat-lista__fecha">{fechaLista(c.ultimoMensaje?.creado)}</span>
                {c.noLeidos > 0 && (
                  <span
                    className="chat-contador"
                    aria-label={`${c.noLeidos} ${c.noLeidos === 1 ? 'mensaje sin leer' : 'mensajes sin leer'}`}
                  >
                    {textoContador(c.noLeidos)}
                  </span>
                )}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default ListaConversaciones
