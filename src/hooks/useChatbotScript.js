import { useEffect } from 'react'
import { CHATBOT_SCRIPT_ID, CHATBOT_SCRIPT_SRC, chatbotHabilitado } from '../utils/chatbot'

/**
 * Inyecta el script del agente de Jotform mientras el componente está montado.
 * No hace nada si VITE_CHATBOT_ENABLED no es 'true'.
 */
export function useChatbotScript() {
  useEffect(() => {
    if (!chatbotHabilitado()) return undefined

    const script = document.createElement('script')
    script.src = CHATBOT_SCRIPT_SRC
    script.async = true
    script.id = CHATBOT_SCRIPT_ID

    // Evitamos añadirlo si ya existe
    if (!document.getElementById(script.id)) {
      document.body.appendChild(script)
    }

    return () => {
      const existingScript = document.getElementById(script.id)
      if (existingScript) {
        existingScript.remove()
      }
    }
  }, [])
}
