import { useState } from 'react'
import { Outlet, useMatch } from 'react-router-dom'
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
 * >= 1024 px: carril izquierdo sticky "Filtros" (las páginas proyectan allí sus filtros; vacío = sin espacio) + panel principal.
 * >= 1280 px: además "Tus planes" como columna derecha sticky. Por debajo de 1024 px, solo el panel principal.
 * El scroll es el del documento.
 */
function Marco({ isDarkMode, toggleTheme }) {
  const conRail = useAnchoMinimo(BREAKPOINTS.lg)
  const conPlanes = useAnchoMinimo(1280)
  const [rail, setRail] = useState(null)
  // /mensajes y /mensajes/:id son pantallas de alto completo (tipo app): sin pie de página
  const enMensajes = useMatch('/mensajes/*') !== null
  // Perfiles (propio y ajeno): el pie va en su propio panel, bajo el pliegue
  const propio = useMatch('/perfil')
  const ajeno = useMatch('/perfil/:username')
  const enPerfil = propio !== null || ajeno !== null
  return (
    <BusquedaProvider>
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
      <RailDerechoProvider elemento={rail}>
        <div className="ui-marco">
          {conRail && <aside ref={setRail} className="ui-panel ui-rail" aria-label="Filtros" />}
          {enPerfil ? (
            <div className="ui-marco__columna">
              <main className="ui-panel ui-principal ui-principal--perfil">
                <Outlet />
              </main>
              <div className="ui-panel ui-pie-panel" data-testid="pie-panel">
                <Footer />
              </div>
            </div>
          ) : (
            <main className="ui-panel ui-principal">
              <Outlet />
              {!enMensajes && <Footer />}
            </main>
          )}
          {conPlanes && <TusPlanes />}
        </div>
      </RailDerechoProvider>
    </BusquedaProvider>
  )
}

export default Marco
