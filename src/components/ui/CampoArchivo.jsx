import { useId } from 'react'
import Icono from './Icono'

/**
 * Subida de archivo: caja clicable con ícono + texto (o vista previa con `alt`, o el nombre del archivo).
 * El `<input type="file">` queda dentro de la etiqueta (accesible por teclado) y reenvía `name`, `accept` y `onChange`.
 */
function CampoArchivo({
  etiqueta,
  icono,
  textoAccion = 'Seleccionar archivo',
  vistaPrevia,
  alt = '',
  nombreArchivo,
  ayuda,
  error,
  className = '',
  ...resto
}) {
  const id = useId()
  const idAyuda = `${id}-ayuda`
  const idError = `${id}-error`
  const descripcion = [ayuda && idAyuda, error && idError].filter(Boolean).join(' ') || undefined

  return (
    <div className={`ui-archivo ${className}`.trim()}>
      <label className="ui-archivo__caja">
        <span className="ui-campo-etiqueta">{etiqueta}</span>
        <input
          type="file"
          className="solo-lectores"
          aria-invalid={error ? true : undefined}
          aria-describedby={descripcion}
          {...resto}
        />
        <span className="ui-archivo__zona">
          {vistaPrevia ? (
            <img src={vistaPrevia} alt={alt} className="ui-archivo__vista" />
          ) : (
            <>
              <Icono nombre={icono} />
              <span>{nombreArchivo ?? textoAccion}</span>
            </>
          )}
        </span>
      </label>
      {ayuda && (
        <p id={idAyuda} className="ui-archivo__ayuda">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} className="ui-campo-error">
          {error}
        </p>
      )}
    </div>
  )
}

export default CampoArchivo
