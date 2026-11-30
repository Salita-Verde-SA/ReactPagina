import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import CargaRumble from '../ui/CargaRumble'

/**
 * Base de las guardas de ruta.
 * - cargando: indicador (no se decide nada hasta conocer la sesión)
 * - anónimo: `/login?redirect=<ruta actual>`
 * - autenticado sin el rol que cumple `permitido(usuario)`: `/403` ("Esta zona es VIP…"), o `destinoDenegado(usuario)`
 *   si la guarda conoce un destino mejor (devuelve una ruta o `null`)
 */
export default function GuardaRuta({ children, permitido, destinoDenegado }) {
  const { autenticado, cargando, usuario } = useAuth()
  const location = useLocation()

  if (cargando) {
    return (
      <div className="ui-guarda-carga">
        <CargaRumble etiqueta="Cargando…" tamanio="lg" mostrarEtiqueta />
      </div>
    )
  }

  if (!autenticado) {
    const destino = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${destino}`} replace />
  }

  if (permitido && !permitido(usuario)) {
    return <Navigate to={destinoDenegado?.(usuario) || '/403'} replace />
  }

  return children
}
