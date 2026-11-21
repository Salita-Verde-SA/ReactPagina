import { Link, Outlet } from 'react-router-dom'
import Footer from '../Footer'
import '../../css/shell/marco.css'

/** Marco de login/registro: logo y panel centrado, sin navegación. */
function MarcoAutenticacion() {
  return (
    <div className="ui-marco-auth">
      <Link to="/" className="ui-header__marca ui-marco-auth__marca">
        <img src="/img/paletaenverde.png" alt="" width="30" height="30" />
        <span>Rumble</span>
      </Link>
      <main className="ui-panel ui-principal ui-marco-auth__panel">
        <Outlet />
        <Footer />
      </main>
    </div>
  )
}

export default MarcoAutenticacion
