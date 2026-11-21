import { limitar } from '../../utils/limitar'

/** Selector de cantidad con botones − / +, límites y valor anunciado (`aria-live="polite"`). */
function Cantidad({ valor, min = 0, max = 99, onCambio, etiqueta = '' }) {
  const sufijo = etiqueta ? ` ${etiqueta}` : ''
  return (
    <div className="ui-cantidad" role="group" aria-label={etiqueta ? `Cantidad de ${etiqueta}` : 'Cantidad'}>
      <button
        type="button"
        className="ui-cantidad__boton"
        aria-label={`Disminuir${sufijo}`}
        disabled={valor <= min}
        onClick={() => onCambio?.(limitar(valor - 1, min, max))}
      >
        −
      </button>
      <span className="ui-cantidad__valor" aria-live="polite">
        {valor}
      </span>
      <button
        type="button"
        className="ui-cantidad__boton"
        aria-label={`Aumentar${sufijo}`}
        disabled={valor >= max}
        onClick={() => onCambio?.(limitar(valor + 1, min, max))}
      >
        +
      </button>
    </div>
  )
}

export default Cantidad
