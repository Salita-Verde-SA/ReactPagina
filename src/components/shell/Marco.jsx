import { Outlet } from 'react-router-dom'
import { useAnchoMinimo } from '../../hooks/useAnchoMinimo'
import { BREAKPOINTS } from '../../utils/breakpoints'
import Header from '../Header'
import Footer from '../Footer'
import TusPlanes from './TusPlanes'
import '../../css/shell/marco.css'

/**
 * Marco de la app (design D9): header sobre el marco negro y, debajo, paneles redondeados.
 * >= 1024 px: "Tus planes" (sticky) + panel principal; el resto, solo el panel principal.
 * El scroll es el del documento.
 */
function Marco({ isDarkMode, toggleTheme }) {
  const conLateral = useAnchoMinimo(BREAKPOINTS.lg)
  return (
    <>
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
      <div className="ui-marco">
        {conLateral && <TusPlanes />}
        <main className="ui-panel ui-principal">
          <Outlet />
          <Footer />
        </main>
      </div>
    </>
  )
}

export default Marco
