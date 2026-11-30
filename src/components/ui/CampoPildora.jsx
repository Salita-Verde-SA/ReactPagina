import { useId, useLayoutEffect, useRef } from 'react'
import '../../css/ui/campoPildora.css'

/**
 * Campo de texto en una pildora (el mismo patron del compositor de comentarios y del buscador): un solo contenedor con
 * el vidrio/borde, sin caja interior ni anillo verde. La etiqueta es accesible pero no se ve. Crece solo al escribir
 * mas (hasta `maxLineas`), muestra el contador recien pasado `contadorDesde` y deja `inicio` (avatar) a la izquierda y
 * `acciones` (iconos) a la derecha. Enter llama a `onEnviar` y no agrega saltos salvo `permiteSalto`; Escape llama a
 * `onCancelar`. `variante="foto"` usa el vidrio sobre fotos (visor); `"tarjeta"` el fondo de las tarjetas.
 */
function CampoPildora({
  etiqueta,
  value,
  onChange,
  maxLength,
  contadorDesde,
  maxLineas = 3,
  variante = 'tarjeta',
  inicio,
  acciones,
  error,
  permiteSalto = false,
  onEnviar,
  onCancelar,
  className = '',
  campoRef,
  id,
  ...resto
}) {
  const generado = useId()
  const idCampo = id ?? generado
  const idError = `${idCampo}-error`
  const propio = useRef(null)
  const ref = campoRef ?? propio

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    const linea = parseFloat(getComputedStyle(el).lineHeight) || 18
    el.style.height = `${Math.min(el.scrollHeight || linea, linea * maxLineas)}px`
  }, [value, maxLineas, ref])

  const largo = [...String(value ?? '')].length
  const alTeclear = (e) => {
    resto.onKeyDown?.(e)
    if (e.defaultPrevented) return
    if (e.key === 'Escape' && onCancelar) {
      e.preventDefault()
      e.stopPropagation()
      onCancelar()
    } else if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing && !permiteSalto) {
      e.preventDefault()
      onEnviar?.()
    }
  }

  return (
    <div className={`ui-pildora-campo-grupo ${className}`.trim()}>
      <div className={`ui-pildora-campo ui-pildora-campo--${variante}`}>
        {inicio && <span className="ui-pildora-campo__inicio">{inicio}</span>}
        <label htmlFor={idCampo} className="solo-lectores">
          {etiqueta}
        </label>
        <textarea
          rows={1}
          autoComplete="off"
          {...resto}
          id={idCampo}
          ref={ref}
          className="ui-pildora-campo__input"
          value={value}
          onChange={onChange}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idError : undefined}
          onKeyDown={alTeclear}
        />
        {contadorDesde != null && largo > contadorDesde && (
          <span className="ui-pildora-campo__contador">{maxLength ? `${largo}/${maxLength}` : largo}</span>
        )}
        {acciones && <span className="ui-pildora-campo__acciones">{acciones}</span>}
      </div>
      {error && (
        <p id={idError} className="ui-pildora-campo__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default CampoPildora
