import { Link } from 'react-router-dom'
import Avatar from '../ui/Avatar'
import AvataresApilados from '../ui/AvataresApilados'
import NombreUsuario from '../ui/NombreUsuario'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import { fechaLista, iconoCompartido, textoContador } from '../../utils/chat'
import { textoEscribiendo, urlFotoGrupo, vistaPrevia } from '../../utils/grupos'
import { chatLista } from '../../utils/textos'
import Icono from '../ui/Icono'
import '../../css/paginas/chat.css'

/** Avatar de un grupo: su foto (solo la ven los miembros) o, sin foto, hasta 3 avatares apilados. */
function AvatarGrupo({ conversacion }) {
  const { grupo } = conversacion
  const foto = urlFotoGrupo(conversacion.id, grupo)
  if (foto) return <img src={foto} alt={grupo.nombre} className="ui-avatar ui-avatar--md" />
  return (
    <span className="chat-lista__avatar-grupo">
      <AvataresApilados
        personas={grupo.avatares ?? []}
        total={Math.max((grupo.cantidadMiembros ?? 1) - 1, (grupo.avatares ?? []).length)}
        nombre={grupo.nombre}
      />
    </span>
  )
}

/**
 * Lista de conversaciones: tarjeta del otro (con presencia si el servidor la entrega) o, en un grupo, su foto o
 * avatares apilados y el nombre; vista previa y no leídos. `escribiendo` (`{ [conversacionId]: personas }`) reemplaza
 * la vista previa por "escribiendo…" (1:1) o la frase del grupo, sin ícono y sin anunciarse a lectores de pantalla en
 * cada sondeo (la fila conserva su nombre accesible).
 */
function ListaConversaciones({ conversaciones, usuarioId, activaId, escribiendo = {} }) {
  return (
    <ul className="chat-lista">
      {conversaciones.map((c) => {
        const esGrupo = c.tipo === 'GRUPO'
        const nombre = esGrupo ? c.grupo.nombre : nombreVisible(c.usuario)
        const activa = c.id === activaId
        const quienes = escribiendo[c.id]
        const escribe = Array.isArray(quienes) && quienes.length > 0
        return (
          <li key={c.id}>
            <Link
              to={`/mensajes/${c.id}`}
              data-conversacion={c.id}
              className={`chat-lista__fila${activa ? ' chat-lista__fila--activa' : ''}${c.noLeidos > 0 ? ' chat-lista__fila--nueva' : ''}`}
              aria-current={activa ? 'page' : undefined}
            >
              {esGrupo ? (
                <AvatarGrupo conversacion={c} />
              ) : (
                <Avatar src={urlFotoUsuario(c.usuario)} nombre={nombre} estado={c.usuario.estadoActividad} />
              )}
              <span className="chat-lista__textos">
                <span className="chat-lista__nombre">
                  {esGrupo ? nombre : <NombreUsuario verificado={c.usuario.verificado === true}>{nombre}</NombreUsuario>}
                </span>
                {escribe ? (
                  <span className="chat-lista__previa chat-lista__previa--escribiendo">
                    {esGrupo ? textoEscribiendo(quienes) : chatLista.escribiendo}
                  </span>
                ) : (
                  <span className="chat-lista__previa">
                    {iconoCompartido(c.ultimoMensaje) && <Icono nombre={iconoCompartido(c.ultimoMensaje)} tamanio={14} />}
                    {vistaPrevia(c, usuarioId)}
                  </span>
                )}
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
