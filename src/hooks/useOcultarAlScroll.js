import { useEffect, useRef, useState } from 'react'
import { usePrefiereMenosMovimiento } from './usePrefiereMenosMovimiento'

/**
 * `true` cuando la barra debe ocultarse: al bajar (más de `umbral` px desde el último punto de referencia)
 * se oculta y al subir reaparece; arriba del todo siempre es visible. Con movimiento reducido no se oculta.
 */
export function useOcultarAlScroll(umbral = 8) {
  const reducido = usePrefiereMenosMovimiento()
  const [oculta, setOculta] = useState(false)
  const referencia = useRef(0)

  useEffect(() => {
    if (reducido) {
      setOculta(false)
      return undefined
    }
    referencia.current = window.scrollY
    const alScroll = () => {
      const y = window.scrollY
      if (y <= 0) {
        referencia.current = 0
        setOculta(false)
        return
      }
      const delta = y - referencia.current
      if (Math.abs(delta) < umbral) return
      referencia.current = y
      setOculta(delta > 0)
    }
    window.addEventListener('scroll', alScroll, { passive: true })
    return () => window.removeEventListener('scroll', alScroll)
  }, [reducido, umbral])

  return reducido ? false : oculta
}
