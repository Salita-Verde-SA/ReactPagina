import { useId } from 'react'

/** Campo de formulario con label asociado, error accesible y soporte de input, select y textarea. `accion` es un nodo opcional dentro del campo (p. ej. mostrar contraseña). */
function Campo({ etiqueta, error, as = 'input', id, className = '', accion, children, ...resto }) {
  const Elemento = as
  const generado = useId()
  const idCampo = id ?? generado
  const idError = `${idCampo}-error`
  return (
    <div className={`ui-campo-grupo ${className}`.trim()}>
      <label htmlFor={idCampo} className="ui-campo-etiqueta">
        {etiqueta}
      </label>
      {(() => {
        const campo = (
          <Elemento
            id={idCampo}
            className={accion ? 'ui-campo ui-campo--con-accion' : 'ui-campo'}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? idError : undefined}
            {...resto}
          >
            {children}
          </Elemento>
        )
        return accion ? (
          <div className="ui-campo-envoltorio">
            {campo}
            <span className="ui-campo-envoltorio__accion">{accion}</span>
          </div>
        ) : (
          campo
        )
      })()}
      {error && (
        <p id={idError} className="ui-campo-error">
          {error}
        </p>
      )}
    </div>
  )
}

export default Campo
