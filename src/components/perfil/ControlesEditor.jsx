import { useEffect, useState } from 'react'
import { segmentoRango } from '../../utils/segmentoRango'
import { fototecaTextos } from '../../utils/textos'
import Icono from '../ui/Icono'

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

/**
 * Tarjeta plegable de un grupo de controles. La cabecera es un botón dentro del título (`aria-expanded` y
 * `aria-controls`; Enter y Espacio lo conmutan) con el nombre a la izquierda, un punto verde si el grupo tiene valores
 * editados y un chevron a la derecha que gira al abrir. Arranca abierta solo si es la del grupo activo (`activa`) y se abre
 * sola cuando la herramienta cambia a ella; se pueden tener varias abiertas. Con `fija` (Filtros en escritorio) no se pliega y la
 * cabecera es solo un título. El "Restablecer" del grupo va dentro del cuerpo.
 * Plegar es solo visual (`visibility`): el contenido sigue en el árbol, pero no recibe foco ni lo lee un lector de pantalla.
 */
export function Tarjeta({ id, grupo, activa, nombre, onRestablecer, creativa = false, editada = false, fija = false, children }) {
  const [abiertaPropia, setAbierta] = useState(Boolean(activa))
  const abierta = fija || abiertaPropia
  useEffect(() => {
    if (activa) setAbierta(true)
  }, [activa])
  const idCuerpo = `${id}-cuerpo`
  const idEditado = `${id}-editado`
  return (
    <section className="editor-foto__tarjeta" data-activa={activa} data-grupo={grupo} data-creativa={creativa || undefined} data-abierta={abierta} data-fija={fija || undefined} aria-labelledby={id}>
      <h3 id={id} className="editor-foto__tarjeta-titulo">
        {fija ? (
          <span className="editor-foto__tarjeta-cabecera editor-foto__tarjeta-cabecera--fija">{nombre}</span>
        ) : (
          <button
            type="button"
            className="editor-foto__tarjeta-cabecera"
            aria-expanded={abierta}
            aria-controls={idCuerpo}
            aria-describedby={editada ? idEditado : undefined}
            onClick={() => setAbierta((v) => !v)}
          >
            <span className="editor-foto__tarjeta-nombre">{nombre}</span>
            <Icono nombre="chevron" className="editor-foto__chevron" />
          </button>
        )}
      </h3>
      {editada && !fija && (
        <>
          <span className="editor-foto__editado" aria-hidden="true" title={T.editado} />
          <span id={idEditado} className="editor-foto__solo-lectores">
            {T.editado}
          </span>
        </>
      )}
      <div id={idCuerpo} className="editor-foto__tarjeta-cuerpo">
        <div className="editor-foto__tarjeta-interior">
          {onRestablecer && (
            <button type="button" className="editor-foto__reset" aria-label={T.restablecerSeccion(nombre)} onClick={onRestablecer}>
              {T.restablecer}
            </button>
          )}
          {children}
        </div>
      </div>
    </section>
  )
}
