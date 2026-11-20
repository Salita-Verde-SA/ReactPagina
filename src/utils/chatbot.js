/** Id del <script> del agente de Jotform inyectado en el documento. */
export const CHATBOT_SCRIPT_ID = 'jotform-agent-script'

/** URL del embed del agente de Jotform. */
export const CHATBOT_SCRIPT_SRC =
  'https://cdn.jotfor.ms/agent/embedjs/019a35e6298e7fba98a93daa086316a91047/embed.js'

/**
 * Indica si el chatbot está habilitado. Solo la cadena exacta 'true' en
 * VITE_CHATBOT_ENABLED lo activa; cualquier otro valor lo deja apagado.
 */
export function chatbotHabilitado(env = import.meta.env) {
  return env.VITE_CHATBOT_ENABLED === 'true'
}
