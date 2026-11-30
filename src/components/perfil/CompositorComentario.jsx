import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fototecaInteraccionesTextos, textoDeError } from '../../utils/textos'
import '../../css/paginas/panelComentarios.css'

const T = fototecaInteraccionesTextos.hoja
const TP = fototecaInteraccionesTextos.panel
const MAXIMO = T.maximo
const CONTADOR_DESDE = 250
const LINEAS_MAXIMAS = 4

/**
 * Compositor de comentarios, el mismo en la columna de escritorio y en la hoja móvil: una píldora con un campo de una
 * línea que solo crece al escribir más (hasta 4 líneas, sin asa de redimensionado), "Publicar" adentro a la derecha
 * (verde cuando hay texto) y el contador recién pasados los 250 caracteres. La etiqueta es accesible pero no se ve. El
 * foco se muestra una sola vez, en la píldora (ver `panelComentarios.css`). Enter publica; Mayús+Enter agrega un salto.
 * `onPublicar(texto)` debe devolver una promesa y lanzar si falla (se conserva el texto y se explica). Con `enfocar` el
 * cursor queda en el campo apenas aparece.
 */
function CompositorComentario({ onPublicar, enfocar = false, campoRef }) {
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const [publicando, setPublicando] = useState(false)
  const propio = useRef(null)
  const campo = campoRef ?? propio

  useEffect(() => {
    if (enfocar) campo.current?.focus()
  }, [enfocar, campo])

  // Altura según el contenido, con tope de 4 líneas: una línea en reposo, crece solo al escribir más.
  useLayoutEffect(() => {
    const el = campo.current
    if (!el) return
    el.style.height = 'auto'
    const linea = parseFloat(getComputedStyle(el).lineHeight) || 18
    el.style.height = `${Math.min(el.scrollHeight || linea, linea * LINEAS_MAXIMAS)}px`
  }, [texto, campo])

  const largo = [...texto].length
  const sobra = largo > MAXIMO
  const puede = texto.trim().length > 0 && !sobra && !publicando

  const enviar = async (evento) => {
    evento?.preventDefault()
    if (!puede) return
    setPublicando(true)
    setError('')
    try {
      await onPublicar(texto)
      setTexto('')
    } catch (e) {
      setError(textoDeError(e, T.errorPublicar))
    } finally {
      setPublicando(false)
      campo.current?.focus()
    }
  }

  const alTeclear = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) enviar(e)
  }

  return (
    <form className="perfil-panel__compositor" onSubmit={enviar}>
      {error && (
        <p className="perfil-panel__error" role="alert">
          {error}
        </p>
      )}
      <div className="perfil-panel__pildora">
        <textarea
          ref={campo}
          rows={1}
          className="perfil-panel__input"
          aria-label={T.campo}
          placeholder={TP.placeholder}
          autoComplete="off"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alTeclear}
          disabled={publicando}
        />
        {largo > CONTADOR_DESDE && (
          <span className={`perfil-panel__contador${sobra ? ' perfil-panel__contador--sobra' : ''}`}>{T.contador(largo, MAXIMO)}</span>
        )}
        <button type="submit" className={`perfil-panel__publicar${puede ? ' perfil-panel__publicar--activo' : ''}`} disabled={!puede}>
          {T.publicar}
        </button>
      </div>
    </form>
  )
}

export default CompositorComentario
