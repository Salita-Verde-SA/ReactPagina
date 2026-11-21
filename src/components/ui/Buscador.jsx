import { useId, useRef, useState } from 'react'
import Icono from './Icono'

/**
 * Buscador: tarjeta con relieve que contiene el campo hundido y, a la derecha, un mini botón circular en relieve que
 * envía (`<form role="search">` + label oculto + `<input type="search">`).
 * `variante="linea"` (header móvil): campo plano con la lupa a la izquierda y, con `limpiable`, un × para borrar.
 * `onEnviar(texto)` recibe el texto recortado y no se llama con vacío. Con `valor` es controlado.
 */
function Buscador({
  valor,
  onCambio,
  onEnviar,
  etiqueta = 'Buscar eventos o lugares',
  placeholder = '¿A dónde querés ir hoy?',
  className = '',
  inputRef,
  formRef,
  variante = 'relieve',
  limpiable = false,
  inputProps,
  ...resto
}) {
  const id = useId()
  const propio = useRef(null)
  const [interno, setInterno] = useState('')
  const controlado = valor !== undefined
  const texto = controlado ? valor : interno

  const cambiar = (e) => {
    if (!controlado) setInterno(e.target.value)
    onCambio?.(e.target.value)
  }

  const enviar = (e) => {
    e.preventDefault()
    const limpio = texto.trim()
    if (limpio) onEnviar?.(limpio)
  }

  const linea = variante === 'linea'
  const campo = (el) => {
    propio.current = el
    if (typeof inputRef === 'function') inputRef(el)
    else if (inputRef) inputRef.current = el
  }
  const limpiar = () => {
    if (!controlado) setInterno('')
    onCambio?.('')
    propio.current?.focus()
  }

  const enviarBoton = (
    <button type="submit" className="ui-buscador__enviar" aria-label="Enviar búsqueda">
      <Icono nombre="buscar" />
    </button>
  )

  return (
    <form
      ref={formRef}
      role="search"
      className={`ui-buscador${linea ? ' ui-buscador--linea' : ''} ${className}`.trim()}
      onSubmit={enviar}
      {...resto}
    >
      <label htmlFor={id} className="solo-lectores">
        {etiqueta}
      </label>
      {/* En línea la lupa va a la izquierda (primero en el DOM: el orden de tabulación sigue al visual) */}
      {linea && enviarBoton}
      <input id={id} ref={campo} type="search" value={texto} onChange={cambiar} placeholder={placeholder} autoComplete="off" {...inputProps} />
      {linea && limpiable && texto && (
        <button type="button" className="ui-buscador__limpiar" aria-label="Borrar búsqueda" onClick={limpiar}>
          <Icono nombre="cerrar" />
        </button>
      )}
      {!linea && enviarBoton}
    </form>
  )
}

export default Buscador
