import { useCallback, useEffect, useRef, useState } from 'react'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import BotonCircular from './BotonCircular'
import SeccionCabecera from './SeccionCabecera'

/**
 * Sección con carrusel horizontal: cabecera (título, flechas y "Mostrar todo") + fila desplazable con scroll-snap.
 * Las flechas (solo escritorio con puntero fino, ver CSS) desplazan el ancho visible; se deshabilitan en los
 * extremos con `aria-disabled` y no aparecen si no hay desborde. La rueda y el trackpad usan el scroll nativo.
 */
function Carrusel({ titulo, subtitulo, to, className = '', children }) {
  const ref = useRef(null)
  const reducido = usePrefiereMenosMovimiento()
  const [estado, setEstado] = useState({ desborde: false, alInicio: true, alFinal: true })

  const medir = useCallback(() => {
    const el = ref.current
    if (!el) return
    const maximo = el.scrollWidth - el.clientWidth
    setEstado({ desborde: maximo > 1, alInicio: el.scrollLeft <= 1, alFinal: el.scrollLeft >= maximo - 1 })
  }, [])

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
    el.scrollBy({ left: sentido * el.clientWidth, behavior: reducido ? 'auto' : 'smooth' })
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
      <div ref={ref} className={`ui-carrusel ${className}`.trim()} onScroll={medir}>
        {children}
      </div>
    </section>
  )
}

export default Carrusel
