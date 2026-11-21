import { useId } from 'react'
import Icono from './Icono'

/** Tipos que siempre muestran contenido (formato o valor): su etiqueta flotante nunca vuelve al centro. */
const TIPOS_SIEMPRE_LLENOS = ['date', 'time', 'month', 'week', 'datetime-local']

/** Campo de formulario con label asociado, error accesible y soporte de input, select y textarea. `accion` es un nodo opcional dentro del campo a la derecha (p. ej. mostrar contraseña); `icono` (nombre de `Icono`) pone un ícono decorativo apagado a la izquierda. `etiquetaFlotante` dibuja la etiqueta dentro de la casilla como placeholder que sube al enfocar o con contenido (CSS con :placeholder-shown / :focus-within / autofill; sin JS). */
function Campo({ etiqueta, etiquetaFlotante = false, error, as = 'input', id, className = '', accion, icono, children, ...resto }) {
  const Elemento = as
  const generado = useId()
  const idCampo = id ?? generado
  const idError = `${idCampo}-error`
  const siempreFlotada = etiquetaFlotante && (as === 'select' || TIPOS_SIEMPRE_LLENOS.includes(resto.type))
  const placeholder = etiquetaFlotante && as === 'input' ? (resto.placeholder ?? ' ') : resto.placeholder
  const etiquetaNodo = (
    <label htmlFor={idCampo} className={`ui-campo-etiqueta${etiquetaFlotante ? ' ui-campo-etiqueta--flotante' : ''}`}>
      {etiqueta}
    </label>
  )
  return (
    <div className={`ui-campo-grupo ${className}`.trim()}>
      {!etiquetaFlotante && etiquetaNodo}
      {(() => {
        const campo = (
          <Elemento
            id={idCampo}
            className={`ui-campo${etiquetaFlotante ? ' ui-campo--flotante' : ''}${accion ? ' ui-campo--con-accion' : ''}${icono ? ' ui-campo--con-icono' : ''}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? idError : undefined}
            {...resto}
            {...(placeholder !== undefined ? { placeholder } : {})}
          >
            {children}
          </Elemento>
        )
        return accion || icono || etiquetaFlotante ? (
          <div
            className={`ui-campo-envoltorio${etiquetaFlotante ? ' ui-campo-envoltorio--flotante' : ''}`}
            data-flotada={siempreFlotada ? 'siempre' : undefined}
          >
            {icono && <Icono nombre={icono} className="ui-campo-envoltorio__icono" />}
            {campo}
            {etiquetaFlotante && etiquetaNodo}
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
