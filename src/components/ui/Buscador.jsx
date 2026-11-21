import { useId, useState } from 'react'
import Icono from './Icono'

/**
 * Buscador: tarjeta con relieve que contiene el campo hundido y, a la derecha, un mini botón circular en relieve que
 * envía (`<form role="search">` + label oculto + `<input type="search">`).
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
  inputProps,
  ...resto
}) {
  const id = useId()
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

  return (
    <form ref={formRef} role="search" className={`ui-buscador ${className}`.trim()} onSubmit={enviar} {...resto}>
      <label htmlFor={id} className="solo-lectores">
        {etiqueta}
      </label>
      <input id={id} ref={inputRef} type="search" value={texto} onChange={cambiar} placeholder={placeholder} autoComplete="off" {...inputProps} />
      <button type="submit" className="ui-buscador__enviar" aria-label="Enviar búsqueda">
        <Icono nombre="buscar" />
      </button>
    </form>
  )
}

export default Buscador
