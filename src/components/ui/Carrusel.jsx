import { useCallback, useEffect, useRef, useState } from 'react'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import BotonCircular from './BotonCircular'
import SeccionCabecera from './SeccionCabecera'
import { animarScroll, siguienteDestino } from '../../utils/animarScroll'

/**
 * Sección con carrusel horizontal: cabecera (título, flechas y "Mostrar todo") + fila desplazable con scroll-snap.
 * Las flechas (solo escritorio con puntero fino, ver CSS) desplazan el ancho visible; se deshabilitan en los
 * extremos con `aria-disabled` y no aparecen si no hay desborde. La rueda y el trackpad usan el scroll nativo.
 * El desplazamiento de las flechas es una animación propia (650 ms, easeInOutCubic) que termina alineada a una
 * tarjeta; un clic nuevo la continúa y la rueda/el toque del usuario la cancelan (ver utils/animarScroll).
 */
function Carrusel({ titulo, subtitulo, to, className = '', children }) {
  const ref = useRef(null)
  const reducido = usePrefiereMenosMovimiento()
  const animacion = useRef(null)
  const objetivo = useRef(null)
  const [estado, setEstado] = useState({ desborde: false, alInicio: true, alFinal: true })

  const medir = useCallback(() => {
    const el = ref.current
    if (!el) return
    const maximo = el.scrollWidth - el.clientWidth
    const nuevo = { desborde: maximo > 1, alInicio: el.scrollLeft <= 1, alFinal: el.scrollLeft >= maximo - 1 }
    setEstado((previo) => (Object.keys(nuevo).every((k) => previo[k] === nuevo[k]) ? previo : nuevo))
  }, [])

  const detener = useCallback(() => {
    animacion.current?.cancelar()
    animacion.current = null
    objetivo.current = null
  }, [])

  useEffect(() => detener, [detener])

  useEffect(() => {
    medir()
    window.addEventListener('resize', medir)
    const observador = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null
    if (observador && ref.current) observador.observe(ref.current)
    return () => {
      window.removeEventListener('resize', medir)
      observador?.disconnect()
    }
  }, [medir, children])

  const desplazar = (sentido) => {
    const el = ref.current
    if (!el) return
    // Si ya hay una animación en curso, el nuevo destino se cuenta desde su destino (clics seguidos = páginas seguidas).
    const base = objetivo.current ?? el.scrollLeft
    const izquierda = el.getBoundingClientRect().left
    const posiciones = [...el.children].map((hijo) => hijo.getBoundingClientRect().left - izquierda + el.scrollLeft)
    const destino = siguienteDestino(posiciones, base, el.clientWidth, el.scrollWidth - el.clientWidth, sentido)
    animacion.current?.cancelar()
    objetivo.current = destino
    animacion.current = animarScroll(el, destino, {
      reducido,
      alTerminar: () => {
        objetivo.current = null
        animacion.current = null
        medir()
      },
    })
  }

  const flechas = estado.desborde && (
    <div className="ui-carrusel-flechas">
      <BotonCircular
        etiqueta="Anterior"
        icono="chevron"
        tamanio="sm"
        className="ui-circular--atras"
        aria-disabled={estado.alInicio}
        onClick={() => !estado.alInicio && desplazar(-1)}
      />
      <BotonCircular
        etiqueta="Siguiente"
        icono="chevron"
        tamanio="sm"
        aria-disabled={estado.alFinal}
        onClick={() => !estado.alFinal && desplazar(1)}
      />
    </div>
  )

  return (
    <section className="ui-seccion">
      <SeccionCabecera titulo={titulo} subtitulo={subtitulo} to={to} acciones={flechas || null} />
      <div
        ref={ref}
        className={`ui-carrusel ${className}`.trim()}
        onScroll={medir}
        onWheel={detener}
        onTouchStart={detener}
        onPointerDown={detener}
      >
        {children}
      </div>
    </section>
  )
}

export default Carrusel
