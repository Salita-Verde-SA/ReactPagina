import GuardaRuta from './GuardaRuta'
import { esAdmin } from '../../utils/roles'

/** Requiere rol ADMIN. */
export default function AdminRoute({ children }) {
  return (
    <GuardaRuta permitido={esAdmin} mensaje="Esta página es solo para administradores.">
      {children}
    </GuardaRuta>
  )
}
