import { useEffect, useRef, useState } from 'react'
import { condicionesDeVideo, puedeReproducirVideo, urlVideoLugar } from '../../utils/video'
import BotonCircular from './BotonCircular'

/**
 * Cabecera de un lugar con video. En escritorio con mouse (y sin movimiento reducido ni ahorro de datos) lo
 * reproduce silenciado en bucle solo mientras está visible, con un botón para pausar (WCAG 2.2.2). En celular,
 * táctil o con movimiento reducido muestra la foto y un botón "Reproducir video" que lo carga con controles.
 */
function VideoLugar({ lugar, portada }) {
  const url = urlVideoLugar(lugar)
  const [automatico] = useState(() => puedeReproducirVideo(condicionesDeVideo()))
  const [enVista, setEnVista] = useState(false)
  const [pausado, setPausado] = useState(false)
  const [manual, setManual] = useState(false)
  const contenedor = useRef(null)
  const video = useRef(null)

  useEffect(() => {
    if (!automatico || !contenedor.current || typeof IntersectionObserver === 'undefined') return undefined
    const observador = new IntersectionObserver(([entrada]) => setEnVista(Boolean(entrada?.isIntersecting)), { threshold: 0.5 })
    observador.observe(contenedor.current)
    return () => observador.disconnect()
  }, [automatico])

  useEffect(() => {
    const elemento = video.current
    if (!elemento) return
    if (automatico && enVista && !pausado) {
      const promesa = elemento.play()
      if (promesa && typeof promesa.catch === 'function') promesa.catch(() => {})
    } else if (automatico) {
      elemento.pause()
    }
  }, [automatico, enVista, pausado])

  useEffect(() => {
    if (manual && video.current) {
      const promesa = video.current.play()
      if (promesa && typeof promesa.catch === 'function') promesa.catch(() => {})
    }
  }, [manual])

  if (!url) return null

  return (
    <div className="ui-lugar-video" ref={contenedor}>
      {automatico ? (
        <>
          <video ref={video} src={url} muted loop playsInline preload="auto" poster={portada || undefined} aria-hidden="true" tabIndex={-1} />
          <BotonCircular
            className="ui-lugar-video__boton"
            etiqueta={pausado ? 'Reproducir video' : 'Pausar video'}
            icono={pausado ? 'play' : 'pausa'}
            onClick={() => setPausado((p) => !p)}
          />
        </>
      ) : manual ? (
        <video ref={video} src={url} controls playsInline poster={portada || undefined} />
      ) : (
        <>
          {portada && <img src={portada} alt="" />}
          <BotonCircular className="ui-lugar-video__boton" etiqueta="Reproducir video" icono="play" onClick={() => setManual(true)} />
        </>
      )}
    </div>
  )
}

export default VideoLugar
