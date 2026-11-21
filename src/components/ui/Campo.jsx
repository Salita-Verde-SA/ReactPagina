import { useId } from 'react'
import Icono from './Icono'

/** Campo de formulario con label asociado, error accesible y soporte de input, select y textarea. `accion` es un nodo opcional dentro del campo a la derecha (p. ej. mostrar contraseña); `icono` (nombre de `Icono`) pone un ícono decorativo apagado a la izquierda. */
function Campo({ etiqueta, error, as = 'input', id, className = '', accion, icono, children, ...resto }) {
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
            className={`ui-campo${accion ? ' ui-campo--con-accion' : ''}${icono ? ' ui-campo--con-icono' : ''}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? idError : undefined}
            {...resto}
          >
            {children}
          </Elemento>
        )
        return accion || icono ? (
          <div className="ui-campo-envoltorio">
            {icono && <Icono nombre={icono} className="ui-campo-envoltorio__icono" />}
            {campo}
            {accion && <span className="ui-campo-envoltorio__accion">{accion}</span>}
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
