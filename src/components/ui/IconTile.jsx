import Icono from './Icono'

/** Botón de categoría: tile con relieve + etiqueta. Activo = verde con brillo. Nombre accesible = etiqueta. */
function IconTile({ icono, etiqueta, activo = false, onClick, ...resto }) {
  return (
    <button type="button" className="ui-tile" aria-pressed={activo} onClick={onClick} {...resto}>
      <span className="ui-tile__icono">
        <Icono nombre={icono} />
      </span>
      <span className="ui-tile__etiqueta">{etiqueta}</span>
    </button>
  )
}

export default IconTile
