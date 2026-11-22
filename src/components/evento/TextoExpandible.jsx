import { useId, useLayoutEffect, useRef, useState } from 'react'

/**
 * Texto recortado a 5 líneas (CSS `line-clamp`) con "Ver más"/"Ver menos" solo si realmente desborda.
 * El botón expone `aria-expanded` y `aria-controls`.
 */
function TextoExpandible({ texto }) {
  const id = useId()
  const ref = useRef(null)
  const [expandido, setExpandido] = useState(false)
  const [desborda, setDesborda] = useState(false)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const medir = () => {
      // Solo se mide recortado: expandido, scrollHeight y clientHeight coinciden y ocultarían el botón.
      if (!expandido) setDesborda(el.scrollHeight > el.clientHeight + 1)
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [texto, expandido])

  return (
    <div className="ui-texto-expandible">
      <p
        id={id}
        ref={ref}
        className={`ui-texto-expandible__texto${expandido ? '' : ' ui-texto-expandible__texto--recortado'}`}
      >
        {texto}
      </p>
      {(desborda || expandido) && (
        <button type="button" className="ui-texto-expandible__boton" aria-expanded={expandido} aria-controls={id} onClick={() => setExpandido((v) => !v)}>
          {expandido ? 'Ver menos' : 'Ver más'}
        </button>
      )}
    </div>
  )
}

export default TextoExpandible
