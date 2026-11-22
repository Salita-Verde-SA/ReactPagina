import { useEffect, useState } from 'react'
import { BREAKPOINTS } from '../../utils/breakpoints'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'

const VIDEO = '/video/login-fondo.mp4'
const POSTER = '/video/login-fondo-poster.png'

const esEscritorio = () => typeof window !== 'undefined' && window.innerWidth >= BREAKPOINTS.lg

/**
 * Fondo de video para el inicio de sesión en escritorio (>= 1024 px): ocupa la mitad izquierda, oscurecido y
 * fundido hacia el formulario. Decorativo (aria-hidden). En celular/tablet no se monta, así no se descarga;
 * con movimiento reducido se muestra solo el fotograma fijo.
 */
function FondoVideoAuth() {
  const [escritorio, setEscritorio] = useState(esEscritorio)
  const reducido = usePrefiereMenosMovimiento()

  useEffect(() => {
    const alRedimensionar = () => setEscritorio(esEscritorio())
    window.addEventListener('resize', alRedimensionar)
    return () => window.removeEventListener('resize', alRedimensionar)
  }, [])

  if (!escritorio) return null

  return (
    <div className="ui-fondo-video" aria-hidden="true">
      {reducido ? (
        <img className="ui-fondo-video__imagen" src={POSTER} alt="" />
      ) : (
        <video
          className="ui-fondo-video__video"
          src={VIDEO}
          poster={POSTER}
          muted
          autoPlay
          loop
          playsInline
          preload="metadata"
          tabIndex={-1}
        />
      )}
    </div>
  )
}

export default FondoVideoAuth
