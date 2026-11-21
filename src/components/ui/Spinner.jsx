/**
 * Indicador de carga. Por defecto anuncia `etiqueta` (role="status"); con `decorativo` solo dibuja el anillo
 * (para ponerlo dentro de un botón que ya tiene su propio estado). Con `mostrarEtiqueta` el texto se ve junto al anillo. Con movimiento reducido el anillo queda estático.
 */
function Spinner({ etiqueta = 'Cargando…', tamanio = 'md', decorativo = false, mostrarEtiqueta = false, className = '' }) {
  const clase = `ui-spinner ui-spinner--${tamanio} ${className}`.trim()
  if (decorativo) {
    return (
      <span className={clase} aria-hidden="true">
        <span className="ui-spinner__anillo" />
      </span>
    )
  }
  return (
    <span role="status" aria-label={etiqueta} className={clase}>
      <span className="ui-spinner__anillo" aria-hidden="true" />
      <span className={mostrarEtiqueta ? 'ui-spinner__texto' : 'solo-lectores'}>{etiqueta}</span>
    </span>
  )
}

export default Spinner
