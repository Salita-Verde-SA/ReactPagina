import { useRef, useState } from 'react'
import Icono from '../ui/Icono'
import { MAX_MENSAJE, UMBRAL_CONTADOR } from '../../utils/chat'

/** Como mucho un aviso de "escribiendo" cada 3 s mientras hay texto. */
const INTERVALO_AVISO_MS = 3000

/**
 * Compositor del chat: campo hundido (como el buscador) con botón circular de envío. Enter envía, Shift+Enter
 * inserta un salto de línea (y no envía mientras se compone con IME). Tope de 1000 caracteres con contador cuando
 * quedan 100 o menos. Si el envío falla conserva el texto y avisa por `onError`.
 */
function Compositor({ onEnviar, onError, onEscribiendo }) {
  const [texto, setTexto] = useState('')
  const enVuelo = useRef(false)
  const campo = useRef(null)
  const ultimoAviso = useRef(0)
  const limpio = texto.trim()
  const restantes = MAX_MENSAJE - texto.length

  const enviar = async () => {
    if (!limpio || enVuelo.current) return
    enVuelo.current = true
    ultimoAviso.current = 0
    try {
      await onEnviar(limpio)
      setTexto('')
      if (campo.current) campo.current.style.height = ''
    } catch (error) {
      onError?.(error)
    } finally {
      enVuelo.current = false
      campo.current?.focus()
    }
  }

  const alTeclear = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) {
      e.preventDefault()
      enviar()
    }
  }

  const alCambiar = (e) => {
    const valor = e.target.value.slice(0, MAX_MENSAJE)
    setTexto(valor)
    if (!valor.trim()) ultimoAviso.current = 0
    else if (Date.now() - ultimoAviso.current >= INTERVALO_AVISO_MS) {
      ultimoAviso.current = Date.now()
      onEscribiendo?.()
    }
    e.target.style.height = 'auto'
    e.target.style.height = `${Math.min(e.target.scrollHeight, 132)}px`
  }

  return (
    <form
      className="chat-compositor"
      onSubmit={(e) => {
        e.preventDefault()
        enviar()
      }}
    >
      <textarea
        ref={campo}
        className="chat-compositor__campo"
        aria-label="Escribí un mensaje"
        placeholder="Escribí un mensaje"
        rows={1}
        maxLength={MAX_MENSAJE}
        value={texto}
        onChange={alCambiar}
        onKeyDown={alTeclear}
        onBlur={() => {
          ultimoAviso.current = 0
        }}
      />
      {restantes <= UMBRAL_CONTADOR && (
        <span className="chat-compositor__contador" data-testid="contador-mensaje" aria-live="polite">
          {restantes}
        </span>
      )}
      <button type="submit" className="ui-buscador__enviar chat-compositor__enviar" aria-label="Enviar mensaje" disabled={!limpio}>
        <Icono nombre="enviar" />
      </button>
    </form>
  )
}

export default Compositor
