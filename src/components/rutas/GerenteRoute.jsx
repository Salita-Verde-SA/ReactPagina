import GuardaRuta from './GuardaRuta'
import { esAdmin, esGerente } from '../../utils/roles'

/** Requiere rol GERENTE (ADMIN también pasa). */
export default function GerenteRoute({ children }) {
  return (
    <GuardaRuta permitido={(usuario) => esGerente(usuario) || esAdmin(usuario)}>
      {children}
    </GuardaRuta>
  )
}
