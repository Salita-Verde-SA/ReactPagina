import { useEffect, useState } from 'react'
import { chatService } from '../services/chatService'

export const INTERVALO_CHAT_MS = 30000
export const EVENTO_CHAT = 'rumble:chat-no-leidos'

/** Avisa a los badges y a la lista de conversaciones que algo cambió (leído, enviado), sin esperar al polling. */
export function avisarNoLeidosChat(cantidad) {
  window.dispatchEvent(new CustomEvent(EVENTO_CHAT, { detail: cantidad }))
}

/**
 * Total de mensajes sin leer. Con `activo` consulta al montar, cada 30 s con la pestaña visible y al volver a ser
 * visible; sin sesión no consulta nunca. Aborta la consulta pendiente al desmontar.
 */
export function useNoLeidosChat(activo) {
  const [cantidad, setCantidad] = useState(0)

  useEffect(() => {
    if (!activo) {
      setCantidad(0)
      return undefined
    }
    const control = new AbortController()
    const consultar = async () => {
      try {
        const n = await chatService.noLeidos({ signal: control.signal })
        if (!control.signal.aborted) setCantidad(n)
      } catch {
        // sin red o sesión vencida: se conserva el último valor
      }
    }
    const alTick = () => {
      if (!document.hidden) consultar()
    }
    const alAvisar = (e) => {
      if (typeof e.detail === 'number') setCantidad(e.detail)
    }
    consultar()
    const intervalo = setInterval(alTick, INTERVALO_CHAT_MS)
    document.addEventListener('visibilitychange', alTick)
    window.addEventListener(EVENTO_CHAT, alAvisar)
    return () => {
      control.abort()
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', alTick)
      window.removeEventListener(EVENTO_CHAT, alAvisar)
    }
  }, [activo])

  return cantidad
}
