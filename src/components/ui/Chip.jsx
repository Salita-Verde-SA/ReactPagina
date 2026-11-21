/** Chip conmutable con LED (género, pestaña, filtro). Activo = hundido + LED verde. */
function Chip({ etiqueta, activo = false, onClick, children, ...resto }) {
  return (
    <button type="button" className="ui-chip" aria-pressed={activo} onClick={onClick} {...resto}>
      <span className="ui-chip__led" aria-hidden="true" />
      {children ?? etiqueta}
    </button>
  )
}

export default Chip
