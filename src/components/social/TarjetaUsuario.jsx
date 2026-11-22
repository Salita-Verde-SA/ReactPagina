import FilaUsuario from '../ui/FilaUsuario'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'

/**
 * Tarjeta de usuario de las listas sociales (`UsuarioTarjetaResponse`): avatar, nombre, @usuario, candado si la
 * cuenta es privada y una ranura de acción. El bloque de identidad enlaza al perfil.
 */
function TarjetaUsuario({ usuario, accion, to, className = '' }) {
  return (
    <FilaUsuario
      nombre={nombreVisible(usuario)}
      username={usuario.username}
      foto={urlFotoUsuario(usuario)}
      to={to ?? `/perfil/${usuario.username}`}
      privada={usuario.privada}
      estado={usuario.estadoActividad}
      verificado={usuario.verificado === true}
      accion={accion}
      className={className}
    />
  )
}

export default TarjetaUsuario
