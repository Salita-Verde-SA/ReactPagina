import Boton from './Boton'
import Spinner from './Spinner'

/**
 * Botón de seguir controlado y sin lógica de red. El estado llega por props.
 *
 * Contrato para `red-social-privacidad`:
 * - `estado`: 'seguir' | 'siguiendo' | 'solicitado' | 'cargando' (cualquier otro valor se trata como 'seguir').
 * - `onSeguir()`: se llama solo en 'seguir'.
 * - `onDejarDeSeguir()`: se llama en 'siguiendo' (dejar de seguir) y en 'solicitado' (cancelar la solicitud).
 * - `teSigue`: en 'seguir', el otro ya me sigue: el texto pasa a "Seguir también".
 * - `nombre`: usuario objetivo; forma parte del nombre accesible ("Seguir a Ana").
 * - 'cargando' queda deshabilitado (aria-busy) y no llama a nada.
 */
function BotonSeguir({ estado = 'seguir', teSigue = false, onSeguir, onDejarDeSeguir, nombre, className = '' }) {
  const sufijo = nombre ? ` a ${nombre}` : ''
  const clase = `ui-seguir ${className}`.trim()

  if (estado === 'cargando') {
    return (
      <Boton variante="secundario" className={clase} disabled aria-busy="true" aria-label={`Actualizando${sufijo}`}>
        <Spinner decorativo tamanio="sm" />
      </Boton>
    )
  }
  if (estado === 'siguiendo') {
    return (
      <Boton variante="secundario" presionado className={clase} aria-label={`Siguiendo${sufijo}`} onClick={() => onDejarDeSeguir?.()}>
        Siguiendo
      </Boton>
    )
  }
  if (estado === 'solicitado') {
    return (
      <Boton variante="secundario" className={clase} aria-label={`Solicitado${sufijo}`} onClick={() => onDejarDeSeguir?.()}>
        Solicitado
      </Boton>
    )
  }
  return (
    <Boton variante="primario" className={clase} aria-label={`${teSigue ? 'Seguir también' : 'Seguir'}${sufijo}`} onClick={() => onSeguir?.()}>
      {teSigue ? 'Seguir también' : 'Seguir'}
    </Boton>
  )
}

export default BotonSeguir
