import { Link } from 'react-router-dom'
import Avatar from './Avatar'
import Icono from './Icono'
import NombreUsuario from './NombreUsuario'

/**
 * Fila de usuario para listas sociales: avatar + nombre + @usuario + una ranura `accion` (p. ej. `BotonSeguir`).
 * Con `to` el bloque de identidad es un único enlace al perfil; la acción queda fuera del enlace.
 * `verificado` pone el tick junto al @usuario (o al nombre si no hay @usuario).
 * La página decide qué va en la ranura: así `red-social-privacidad` conecta solicitudes sin rehacer la presentación.
 */
function FilaUsuario({ nombre, username, foto, to, accion, privada = false, estado, verificado = false, className = '' }) {
  const identidad = (
    <>
      <Avatar src={foto} nombre={nombre} tamanio="md" estado={estado} />
      <span className="ui-fila-usuario__textos">
        <strong>{username ? nombre : <NombreUsuario verificado={verificado}>{nombre}</NombreUsuario>}</strong>
        {username && (
          <span>
            <NombreUsuario verificado={verificado}>@{username}</NombreUsuario>
            {privada && (
              <span role="img" aria-label="Cuenta privada" className="ui-fila-usuario__candado">
                <Icono nombre="candado" tamanio={12} />
              </span>
            )}
          </span>
        )}
      </span>
    </>
  )
  return (
    <div className={`ui-fila-usuario ${className}`.trim()}>
      {to ? (
        <Link to={to} className="ui-fila-usuario__id">
          {identidad}
        </Link>
      ) : (
        <div className="ui-fila-usuario__id">{identidad}</div>
      )}
      {accion && <div className="ui-fila-usuario__accion">{accion}</div>}
    </div>
  )
}

export default FilaUsuario
