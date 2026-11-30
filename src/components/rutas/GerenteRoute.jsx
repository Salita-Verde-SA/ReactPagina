import GuardaRuta from './GuardaRuta'
import { esAdmin, esGerente } from '../../utils/roles'

/**
 * Requiere rol GERENTE. Un ADMIN sin GERENTE no tiene lugar propio (el backend le respondería 403):
 * va a su panel en vez de a una pantalla de error.
 */
export default function GerenteRoute({ children }) {
  return (
    <GuardaRuta
      permitido={esGerente}
      destinoDenegado={(usuario) => (esAdmin(usuario) ? '/vista-administrador' : null)}
    >
      {children}
    </GuardaRuta>
  )
}
