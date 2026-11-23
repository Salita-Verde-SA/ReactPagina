import { useEffect, useRef } from 'react'
import { senalesService } from '../services/senalesService'

const PERMANENCIA_MEDIA_MS = 10_000
const PERMANENCIA_LARGA_MS = 60_000
const MINIMO_MS = 1_000
const TARJETA_VISIBLE = 0.6
const TARJETA_MS = 3_000

/** Tramo de permanencia: CORTA (< 10 s), MEDIA (10 a 60 s) o LARGA (> 60 s). Nunca se envía el tiempo exacto. */
export function tramoDePermanencia(ms) {
  if (ms > PERMANENCIA_LARGA_MS) return 'LARGA'
  if (ms >= PERMANENCIA_MEDIA_MS) return 'MEDIA'
  return 'CORTA'
}

/**
 * Mide cuánto tiempo se miró el detalle de un evento sumando solo mientras la pestaña está visible, y al salir (o al
 * cambiar de evento) envía el tramo. Una visita de menos de un segundo no cuenta (también evita la doble
 * montada del modo estricto). Sin `activo` o sin id no mide nada.
 */
export function useSenalVista(publicacionId, { activo = true } = {}) {
  useEffect(() => {
    if (!activo || !publicacionId) return undefined
    let acumulado = 0
    let desde = document.visibilityState === 'hidden' ? null : Date.now()

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'hidden') {
        if (desde !== null) acumulado += Date.now() - desde
        desde = null
      } else if (desde === null) {
        desde = Date.now()
      }
    }
    document.addEventListener('visibilitychange', alCambiarVisibilidad)

    return () => {
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
      if (desde !== null) acumulado += Date.now() - desde
      if (acumulado < MINIMO_MS) return
      senalesService.registrar({ tipo: 'VISTA_DETALLE', publicacionId, permanencia: tramoDePermanencia(acumulado) })
    }
  }, [publicacionId, activo])
}

/**
 * Señal de "vio la tarjeta": al menos 60 % visible durante 3 s, una vez. Sin `IntersectionObserver` (o con `activo`
 * en falso) no hace nada.
 */
export function useSenalTarjeta(ref, publicacionId, { activo = true } = {}) {
  const idRef = useRef(publicacionId)
  useEffect(() => {
    idRef.current = publicacionId
  })

  useEffect(() => {
    const nodo = ref?.current
    if (!activo || !publicacionId || !nodo || typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') {
      return undefined
    }
    let temporizador = null
    const observador = new window.IntersectionObserver(
      (entradas) => {
        const entrada = entradas[entradas.length - 1]
        const visible = entrada.isIntersecting && entrada.intersectionRatio >= TARJETA_VISIBLE
        if (visible && temporizador === null) {
          temporizador = setTimeout(() => {
            temporizador = null
            observador.disconnect()
            senalesService.registrar({ tipo: 'VISTA_TARJETA', publicacionId: idRef.current })
          }, TARJETA_MS)
        } else if (!visible && temporizador !== null) {
          clearTimeout(temporizador)
          temporizador = null
        }
      },
      { threshold: [0, TARJETA_VISIBLE, 1] }
    )
    observador.observe(nodo)
    return () => {
      clearTimeout(temporizador)
      observador.disconnect()
    }
  }, [ref, publicacionId, activo])
}
