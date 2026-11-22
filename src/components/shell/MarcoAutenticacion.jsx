import { Link, Outlet } from 'react-router-dom'
import Footer from '../Footer'
import ReproductorSpotify from '../ui/ReproductorSpotify'
import '../../css/shell/marco.css'

/** Enlace de Spotify (track, playlist o álbum) del reproductor de las pantallas de cuenta. Vacío = no se muestra. */
const ENLACE_SPOTIFY_AUTH = import.meta.env.VITE_SPOTIFY_LOGIN || 'https://open.spotify.com/intl-es/track/0vbtURX4qv1l7besfwmnD8'

/**
 * Marco de login/registro: marca y panel centrado, sin navegación. El reproductor de Spotify vive acá
 * (no en cada página) para que la música siga sonando al pasar entre login, registro y recuperar contraseña.
 */
function MarcoAutenticacion() {
  return (
    <div className="ui-marco-auth">
      <div className="ui-marco-auth__marca-bloque">
        <Link to="/" className="ui-header__marca ui-marco-auth__marca" aria-label="Rumble, inicio">
          Rumble
        </Link>
        <p className="ui-marco-auth__lema">¿Qué hacemos hoy?</p>
      </div>
      <ReproductorSpotify enlace={ENLACE_SPOTIFY_AUTH} />
      <main className="ui-panel ui-principal ui-marco-auth__panel">
        <Outlet />
        <Footer />
      </main>
    </div>
  )
}

export default MarcoAutenticacion
