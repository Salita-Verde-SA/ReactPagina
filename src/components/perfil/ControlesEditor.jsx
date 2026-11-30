import { segmentoRango } from '../../utils/segmentoRango'
import { fototecaTextos } from '../../utils/textos'

const T = fototecaTextos.editor

/**
 * Control deslizante: etiqueta a la izquierda, valor a la derecha, pista fina con el valor como tramo verde (desde el
 * centro si el rango es bipolar, desde el inicio si no; `--desde`/`--hasta`). Doble clic o Suprimir lo devuelven a `neutro`.
 */
export function Rango({ etiqueta, valor, min, max, paso, neutro = 0, onCambio, formato = (v) => v }) {
  const { desde, hasta } = segmentoRango(valor, min, max, neutro)
  return (
    <label className="editor-foto__rango" title={T.dobleClic}>
      <span className="editor-foto__rango-cabecera">
        <span>{etiqueta}</span>
        <output>{formato(valor)}</output>
      </span>
      <input
        type="range"
        aria-label={etiqueta}
        min={min}
        max={max}
        step={paso}
        value={valor}
        style={{ '--desde': `${desde}%`, '--hasta': `${hasta}%` }}
        onChange={(e) => onCambio(Number(e.target.value))}
        onDoubleClick={() => onCambio(neutro)}
        onKeyDown={(e) => {
          if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault()
            onCambio(neutro)
          }
        }}
      />
    </label>
  )
}

/** Tarjeta de panel: vidrio, título y "Restablecer" propio de la sección. Solo la(s) del grupo activo se ven en móvil. */
export function Tarjeta({ id, grupo, activa, nombre, onRestablecer, creativa = false, children }) {
  return (
    <section className="editor-foto__tarjeta" data-activa={activa} data-grupo={grupo} data-creativa={creativa || undefined} aria-labelledby={id}>
      <div className="editor-foto__tarjeta-cabecera">
        <h3 id={id}>{nombre}</h3>
        {onRestablecer && (
          <button type="button" className="editor-foto__reset" aria-label={T.restablecerSeccion(nombre)} onClick={onRestablecer}>
            {fototecaTextos.editor.restablecer}
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

