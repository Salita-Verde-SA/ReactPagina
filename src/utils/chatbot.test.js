import { describe, it, expect } from 'vitest'
import { chatbotHabilitado, CHATBOT_SCRIPT_ID, CHATBOT_SCRIPT_SRC } from './chatbot'

describe('chatbotHabilitado', () => {
  it('es false cuando la variable no está definida', () => {
    expect(chatbotHabilitado({})).toBe(false)
  })

  it('es false con "false"', () => {
    expect(chatbotHabilitado({ VITE_CHATBOT_ENABLED: 'false' })).toBe(false)
  })

  it.each(['1', 'TRUE', 'True', '', ' true'])('es false con el valor no estricto %j', (valor) => {
    expect(chatbotHabilitado({ VITE_CHATBOT_ENABLED: valor })).toBe(false)
  })

  it('es true solo con la cadena exacta "true"', () => {
    expect(chatbotHabilitado({ VITE_CHATBOT_ENABLED: 'true' })).toBe(true)
  })
})

describe('constantes del chatbot', () => {
  it('expone el id y la URL del script de Jotform', () => {
    expect(CHATBOT_SCRIPT_ID).toBe('jotform-agent-script')
    expect(CHATBOT_SCRIPT_SRC).toMatch(/^https:\/\/cdn\.jotfor\.ms\/agent\/embedjs\/.+\/embed\.js$/)
  })
})
