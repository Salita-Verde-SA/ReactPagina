/**
 * Carga "de página": la paleta de Rumble con un vaivén suave y un brillo verde. Para cargas grandes
 * (sesión inicial, listas principales); los botones y filas siguen con `Spinner`. role="status" con
 * `etiqueta` (visible con `mostrarEtiqueta`). Con movimiento reducido queda quieta.
 * Tamaños: sm 32, md 48, lg 64 px.
 */
function CargaRumble({ etiqueta = 'Cargando…', tamanio = 'md', mostrarEtiqueta = false, className = '' }) {
  return (
    <span role="status" aria-label={etiqueta} className={`ui-carga-rumble ui-carga-rumble--${tamanio} ${className}`.trim()}>
      <img className="ui-carga-rumble__logo" src="/img/paletaenverde.png" alt="" aria-hidden="true" />
      <span className={mostrarEtiqueta ? 'ui-spinner__texto' : 'solo-lectores'}>{etiqueta}</span>
    </span>
  )
}

export default CargaRumble
