import Icono from './Icono'
import Boton from './Boton'

/**
 * Estado vacío: ícono decorativo, una línea de texto, un detalle opcional y como máximo UNA acción.
 * `insignia` (opcional) se muestra entre el ícono y el texto. `accion`: `{ texto, to | onClick, variante? }` (enlace si hay `to`, botón si hay `onClick`).
 */
function EstadoVacio({ icono, texto, detalle, insignia, accion, className = '' }) {
  return (
    <div className={`ui-estado-vacio ${className}`.trim()}>
      <span className="ui-estado-vacio__icono">
        <Icono nombre={icono} />
      </span>
      {insignia}
      <p className="ui-estado-vacio__texto">{texto}</p>
      {detalle && <p className="ui-estado-vacio__detalle">{detalle}</p>}
      {accion && (
        <Boton variante={accion.variante ?? 'primario'} to={accion.to} onClick={accion.onClick}>
          {accion.texto}
        </Boton>
      )}
    </div>
  )
}

export default EstadoVacio
