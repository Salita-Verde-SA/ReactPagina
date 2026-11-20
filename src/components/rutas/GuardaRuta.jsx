import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

/**
 * Base de las guardas de ruta.
 * - cargando: indicador (no se decide nada hasta conocer la sesión)
 * - anónimo: `/login?redirect=<ruta actual>`
 * - sin el rol que cumple `permitido(usuario)`: `/` con un mensaje en el state
 */
export default function GuardaRuta({ children, permitido, mensaje = 'No tenés permiso para ver esa página.' }) {
  const { autenticado, cargando, usuario } = useAuth()
  const location = useLocation()

  if (cargando) {
    return (
      <div
        role="status"
        style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}
      >
        Cargando...
      </div>
    )
  }

  if (!autenticado) {
    const destino = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${destino}`} replace />
  }

  if (permitido && !permitido(usuario)) {
    return <Navigate to="/" replace state={{ mensaje }} />
  }

  return children
}
