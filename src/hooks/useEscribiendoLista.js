import { useEffect, useState } from 'react'
import { chatService } from '../services/chatService'

/** El servidor recuerda cada aviso ~5 s: sondear cada 3 s mantiene el indicador sin parpadeo. */
export const INTERVALO_ESCRIBIENDO_LISTA_MS = 2000

/**
 * "Escribiendo…" de la lista de conversaciones: `{ [conversacionId]: [{ id, nombre }] }`, vacío si nadie escribe.
 * Sondea la ruta liviana al montar y cada 3 s con la pestaña visible (pausa oculta, retoma al volver) y aborta la
 * consulta pendiente al desmontar. Los errores son silenciosos y dejan el mapa vacío (falla seguro: no se muestra).
 */
export function useEscribiendoLista(activo = true) {
  const [escribiendo, setEscribiendo] = useState({})

  useEffect(() => {
    if (!activo) {
      setEscribiendo({})
      return undefined
    }
    const control = new AbortController()
    const consultar = async () => {
      try {
        const respuesta = await chatService.escribiendoLista({ signal: control.signal })
        if (control.signal.aborted) return
        const mapa = {}
        for (const c of respuesta?.conversaciones ?? []) mapa[c.id] = c.personas ?? []
        setEscribiendo(mapa)
      } catch {
        if (!control.signal.aborted) setEscribiendo({})
      }
    }
    const alTick = () => {
      if (!document.hidden) consultar()
    }
    consultar()
    const intervalo = setInterval(alTick, INTERVALO_ESCRIBIENDO_LISTA_MS)
    document.addEventListener('visibilitychange', alTick)
    return () => {
      control.abort()
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', alTick)
    }
  }, [activo])

  return escribiendo
}
