import { useId } from 'react'

/** Campo de formulario con label asociado, error accesible y soporte de input, select y textarea. */
function Campo({ etiqueta, error, as = 'input', id, className = '', children, ...resto }) {
  const Elemento = as
  const generado = useId()
  const idCampo = id ?? generado
  const idError = `${idCampo}-error`
  return (
    <div className={`ui-campo-grupo ${className}`.trim()}>
      <label htmlFor={idCampo} className="ui-campo-etiqueta">
        {etiqueta}
      </label>
      <Elemento
        id={idCampo}
        className="ui-campo"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idError : undefined}
        {...resto}
      >
        {children}
      </Elemento>
      {error && (
        <p id={idError} className="ui-campo-error">
          {error}
        </p>
      )}
    </div>
  )
}

export default Campo
