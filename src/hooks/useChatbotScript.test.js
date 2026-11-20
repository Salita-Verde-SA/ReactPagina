import { describe, it, expect, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { vi } from 'vitest'
import { useChatbotScript } from './useChatbotScript'
import { CHATBOT_SCRIPT_ID, CHATBOT_SCRIPT_SRC } from '../utils/chatbot'

const scripts = () => document.querySelectorAll(`#${CHATBOT_SCRIPT_ID}`)

afterEach(() => {
  vi.unstubAllEnvs()
  scripts().forEach((s) => s.remove())
})

describe('useChatbotScript', () => {
  it('no inyecta el script cuando la variable no está definida', () => {
    vi.stubEnv('VITE_CHATBOT_ENABLED', '')
    renderHook(() => useChatbotScript())
    expect(scripts()).toHaveLength(0)
  })

  it('no inyecta el script con "false"', () => {
    vi.stubEnv('VITE_CHATBOT_ENABLED', 'false')
    renderHook(() => useChatbotScript())
    expect(scripts()).toHaveLength(0)
  })

  it('inyecta exactamente un script async con el src de Jotform cuando está habilitado', () => {
    vi.stubEnv('VITE_CHATBOT_ENABLED', 'true')
    renderHook(() => useChatbotScript())
    expect(scripts()).toHaveLength(1)
    const script = scripts()[0]
    expect(script.getAttribute('src')).toBe(CHATBOT_SCRIPT_SRC)
    expect(script.async).toBe(true)
  })

  it('elimina el script al desmontar', () => {
    vi.stubEnv('VITE_CHATBOT_ENABLED', 'true')
    const { unmount } = renderHook(() => useChatbotScript())
    expect(scripts()).toHaveLength(1)
    unmount()
    expect(scripts()).toHaveLength(0)
  })

  it('no duplica el script si ya existe uno', () => {
    vi.stubEnv('VITE_CHATBOT_ENABLED', 'true')
    const previo = document.createElement('script')
    previo.id = CHATBOT_SCRIPT_ID
    document.body.appendChild(previo)
    renderHook(() => useChatbotScript())
    expect(scripts()).toHaveLength(1)
    expect(scripts()[0]).toBe(previo)
  })
})
