import { Link } from 'react-router-dom'
import Avatar from '../ui/Avatar'
import { urlFotoUsuario } from '../../utils/usuarios'
import '../../css/paginas/perfil.css'

/**
 * Línea "Seguido por" de un perfil ajeno: hasta 3 avatares chicos superpuestos y el texto "N personas que
 * seguís siguen esta cuenta" (`SeguidoresEnComunResponse`). No renderiza nada si no hay ninguna. Con `to`
 * toda la línea enlaza a la lista de seguidores.
 */
function SeguidoPor({ total, muestra, to, className = '' }) {
  if (!total || total < 1) return null
  const texto = total === 1 ? '1 persona que seguís sigue esta cuenta' : `${total} personas que seguís siguen esta cuenta`
  const contenido = (
    <>
      <span className="perfil-seguido-por__avatares" aria-hidden="true">
        {(muestra ?? []).slice(0, 3).map((p) => (
          <Avatar key={p.id} src={urlFotoUsuario(p)} nombre={p.username} tamanio="xxs" />
        ))}
      </span>
      <span className="perfil-seguido-por__texto">{texto}</span>
    </>
  )
  const clase = `perfil-seguido-por ${className}`.trim()
  return to ? (
    <Link to={to} className={clase}>
      {contenido}
    </Link>
  ) : (
    <p className={clase}>{contenido}</p>
  )
}

export default SeguidoPor
