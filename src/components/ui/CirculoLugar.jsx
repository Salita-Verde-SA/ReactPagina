import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { urlImagenLugar as urlImagen } from '../../utils/imagenes'
import { condicionesDeVideo, puedeReproducirVideo, urlVideoLugar } from '../../utils/video'

/** Un solo video de círculo reproduce a la vez: el controlador de módulo pausa el anterior. */
let activo = null

function detenerActivo(excepto) {
  if (activo && activo.video !== excepto) {
    activo.detener()
  }
}

/**
 * Círculo de un lugar (inicio). Muestra la foto y, si el lugar tiene video y el dispositivo tiene puntero fino con
 * hover (y no hay movimiento reducido ni ahorro de datos), lo reproduce silenciado al pasar el mouse o al enfocar.
 * El `<video>` es decorativo, no precarga nada y recibe `src` recién en la primera interacción.
 */
function CirculoLugar({ lugar, etiquetaTipo }) {
  const url = urlVideoLugar(lugar)
  const [puedeVideo] = useState(() => Boolean(url) && puedeReproducirVideo(condicionesDeVideo()))
  const [visible, setVisible] = useState(false)
  const videoRef = useRef(null)
  const logo = urlImagen(lugar.logo)

  const detener = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.pause()
    video.currentTime = 0
    setVisible(false)
    if (activo?.video === video) activo = null
  }, [])

  const iniciar = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    detenerActivo(video)
    if (!video.getAttribute('src')) video.src = url
    activo = { video, detener }
    const promesa = video.play()
    if (promesa && typeof promesa.catch === 'function') promesa.catch(() => {}) // si no arranca queda la foto
  }, [detener, url])

  const alEntrarElPuntero = (evento) => {
    if (evento.pointerType === 'mouse') iniciar()
  }

  return (
    <Link
      to={`/lugar/${lugar.id}`}
      className="ui-lugar"
      onPointerEnter={puedeVideo ? alEntrarElPuntero : undefined}
      onPointerLeave={puedeVideo ? detener : undefined}
      onFocus={puedeVideo ? iniciar : undefined}
      onBlur={puedeVideo ? detener : undefined}
    >
      <span className="ui-lugar__foto">
        {logo && <img src={logo} alt="" />}
        {puedeVideo && (
          <video
            ref={videoRef}
            className={`ui-lugar__video${visible ? ' ui-lugar__video--visible' : ''}`}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => setVisible(true)}
          />
        )}
      </span>
      <h3>{lugar.nombre}</h3>
      {etiquetaTipo && <p>{etiquetaTipo}</p>}
    </Link>
  )
}

export default CirculoLugar
