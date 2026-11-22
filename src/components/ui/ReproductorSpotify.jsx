import { useEffect, useState } from 'react'
import { BREAKPOINTS } from '../../utils/breakpoints'
import Icono from './Icono'

const PATRON_WEB = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist|album)\/([A-Za-z0-9]+)/
const PATRON_URI = /^spotify:(track|playlist|album):([A-Za-z0-9]+)$/

/** Convierte un enlace o URI de Spotify (track, playlist o álbum) en la URL de su reproductor embebido (tema oscuro). */
export function urlEmbedSpotify(enlace) {
  if (!enlace) return null
  const m = String(enlace).trim().match(PATRON_WEB) ?? String(enlace).trim().match(PATRON_URI)
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0` : null
}

const esEscritorio = () => typeof window !== 'undefined' && window.innerWidth >= BREAKPOINTS.lg

/**
 * Mini reproductor de Spotify (solo escritorio): pestaña pegada al borde derecho que despliega el panel al pasar el mouse,
 * al hacer clic o con teclado. El iframe se carga recién la primera vez que se abre y queda montado al cerrar,
 * así la música sigue sonando. Spotify exige que la persona toque play dentro del reproductor.
 */
function ReproductorSpotify({ enlace }) {
  const [escritorio, setEscritorio] = useState(esEscritorio)
  const [abierto, setAbierto] = useState(false)
  const [cargado, setCargado] = useState(false)
  const src = urlEmbedSpotify(enlace)

  useEffect(() => {
    const alRedimensionar = () => setEscritorio(esEscritorio())
    window.addEventListener('resize', alRedimensionar)
    return () => window.removeEventListener('resize', alRedimensionar)
  }, [])

  useEffect(() => {
    if (!abierto) return undefined
    const alTeclear = (e) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [abierto])

  if (!src || !escritorio) return null

  const abrir = () => { setAbierto(true); setCargado(true) }

  return (
    <div
      className={`ui-reproductor${abierto ? ' ui-reproductor--abierto' : ''}`}
      onMouseEnter={abrir}
      onMouseLeave={() => setAbierto(false)}
    >
      <button
        type="button"
        className="ui-reproductor__pestana ui-vidrio-menu"
        aria-label="Música del login en Spotify"
        aria-expanded={abierto}
        aria-controls="reproductor-spotify"
        onClick={abrir}
      >
        <Icono nombre="chevron" className="ui-reproductor__flecha" />
        <Icono nombre="spotify" className="ui-reproductor__logo" />
      </button>
      <div id="reproductor-spotify" className="ui-reproductor__panel ui-vidrio-menu" hidden={!abierto}>
        {cargado && (
          <iframe
            title="Reproductor de Spotify"
            src={src}
            width="320"
            height="152"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          />
        )}
      </div>
    </div>
  )
}

export default ReproductorSpotify
