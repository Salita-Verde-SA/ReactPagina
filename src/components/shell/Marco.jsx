import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAnchoMinimo } from '../../hooks/useAnchoMinimo'
import { BREAKPOINTS } from '../../utils/breakpoints'
import { BusquedaProvider } from '../../context/BusquedaContext'
import { RailDerechoProvider } from '../../context/RailDerechoContext'
import Header from '../Header'
import Footer from '../Footer'
import TusPlanes from './TusPlanes'
import '../../css/shell/marco.css'

/**
 * Marco de la app (design D9): header sobre el marco negro y, debajo, paneles redondeados.
 * >= 1024 px: "Tus planes" (sticky) + panel principal; el resto, solo el panel principal.
 * >= 1280 px: además un carril derecho sticky donde las páginas proyectan sus filtros (si no hay nada, no ocupa lugar).
 * El scroll es el del documento.
 */
function Marco({ isDarkMode, toggleTheme }) {
  const conLateral = useAnchoMinimo(BREAKPOINTS.lg)
  const conRail = useAnchoMinimo(1280)
  const [rail, setRail] = useState(null)
  return (
    <BusquedaProvider>
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
      <RailDerechoProvider elemento={rail}>
        <div className="ui-marco">
          {conLateral && <TusPlanes />}
          <main className="ui-panel ui-principal">
            <Outlet />
            <Footer />
          </main>
          {conRail && <aside ref={setRail} className="ui-panel ui-rail" aria-label="Filtros" />}
        </div>
      </RailDerechoProvider>
    </BusquedaProvider>
  )
}

export default Marco
