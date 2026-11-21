import { useEffect, useState } from 'react'
import { notificacionesService } from '../services/notificacionesService'

const INTERVALO_MS = 60000
const EVENTO = 'rumble:no-leidas'

/** Avisa a las campanas montadas que el contador cambió (p. ej. al marcar como leídas), sin esperar al polling. */
export function avisarNoLeidas(cantidad) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: cantidad }))
}

/**
 * Cantidad de notificaciones sin leer. Con `activo` (hay sesión) consulta al montar, cada 60 s mientras la
 * pestaña está visible, al volver a ser visible y al recuperar el foco. Sin sesión no consulta nunca.
 */
export function useNoLeidas(activo) {
  const [cantidad, setCantidad] = useState(0)

  useEffect(() => {
    if (!activo) {
      setCantidad(0)
      return undefined
    }
    let vigente = true
    const consultar = async () => {
      try {
        const n = await notificacionesService.noLeidas()
        if (vigente) setCantidad(n)
      } catch {
        // sin red o sesión vencida: se conserva el último valor y se reintenta en el próximo ciclo
      }
    }
    const alTick = () => {
      if (!document.hidden) consultar()
    }
    const alVolverVisible = () => {
      if (!document.hidden) consultar()
    }
    const alAvisar = (e) => setCantidad(e.detail)

    consultar()
    const intervalo = setInterval(alTick, INTERVALO_MS)
    document.addEventListener('visibilitychange', alVolverVisible)
    window.addEventListener('focus', consultar)
    window.addEventListener(EVENTO, alAvisar)
    return () => {
      vigente = false
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', alVolverVisible)
      window.removeEventListener('focus', consultar)
      window.removeEventListener(EVENTO, alAvisar)
    }
  }, [activo])

  return cantidad
}
