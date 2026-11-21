import { Link } from 'react-router-dom'
import Avatar from './Avatar'
import Icono from './Icono'

/**
 * Fila de usuario para listas sociales: avatar + nombre + @usuario + una ranura `accion` (p. ej. `BotonSeguir`).
 * Con `to` el bloque de identidad es un único enlace al perfil; la acción queda fuera del enlace.
 * La página decide qué va en la ranura: así `red-social-privacidad` conecta solicitudes sin rehacer la presentación.
 */
function FilaUsuario({ nombre, username, foto, to, accion, privada = false, estado, className = '' }) {
  const identidad = (
    <>
      <Avatar src={foto} nombre={nombre} tamanio="md" estado={estado} />
      <span className="ui-fila-usuario__textos">
        <strong>{nombre}</strong>
        {username && (
          <span>
            @{username}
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
