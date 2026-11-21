/** Interruptor accesible (`role="switch"`). Clic, Espacio y Enter conmutan (comportamiento nativo del botón). */
function Switch({ marcado = false, onCambio, etiqueta, className = '', ...resto }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={marcado}
      aria-label={etiqueta}
      className={`ui-switch ${className}`.trim()}
      onClick={() => onCambio?.(!marcado)}
      {...resto}
    >
      <span className="ui-switch__perilla" aria-hidden="true" />
    </button>
  )
}

export default Switch
