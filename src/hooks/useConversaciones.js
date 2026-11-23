import { useCallback, useEffect, useRef, useState } from 'react'
import { chatService } from '../services/chatService'
import { EVENTO_SALIO_GRUPO } from '../utils/eventosChat'
import { EVENTO_CHAT, INTERVALO_CHAT_MS } from './useNoLeidosChat'

const TAMANIO = 50

/**
 * Lista de conversaciones (hasta 50, por actividad). Refresca cada 30 s con la pestaña visible, al volver a
 * serlo y cuando otro componente avisa un cambio (`avisarNoLeidosChat`). Un error en un refresco conserva la lista.
 */
export function useConversaciones(activo) {
  const [estado, setEstado] = useState({ conversaciones: [], cargando: Boolean(activo), error: null })
  const recargar = useRef(() => {})

  useEffect(() => {
    if (!activo) return undefined
    const control = new AbortController()
    let primera = true
    const cargar = async () => {
      try {
        const pagina = await chatService.listar(0, TAMANIO, { signal: control.signal })
        if (control.signal.aborted) return
        primera = false
        setEstado({ conversaciones: pagina?.contenido ?? [], cargando: false, error: null })
      } catch (error) {
        if (control.signal.aborted) return
        if (primera) setEstado({ conversaciones: [], cargando: false, error })
      }
    }
    const alTick = () => {
      if (!document.hidden) cargar()
    }
    recargar.current = () => {
      primera = true
      setEstado((e) => ({ ...e, cargando: e.conversaciones.length === 0, error: null }))
      cargar()
    }
    cargar()
    const intervalo = setInterval(alTick, INTERVALO_CHAT_MS)
    document.addEventListener('visibilitychange', alTick)
    window.addEventListener(EVENTO_CHAT, alTick)
    const alSalirDeGrupo = (e) => {
      const id = e.detail?.id
      if (id) setEstado((actual) => ({ ...actual, conversaciones: actual.conversaciones.filter((c) => c.id !== id) }))
    }
    window.addEventListener(EVENTO_SALIO_GRUPO, alSalirDeGrupo)
    return () => {
      window.removeEventListener(EVENTO_SALIO_GRUPO, alSalirDeGrupo)
      control.abort()
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', alTick)
      window.removeEventListener(EVENTO_CHAT, alTick)
    }
  }, [activo])

  const reintentar = useCallback(() => recargar.current(), [])
  return { ...estado, reintentar }
}
