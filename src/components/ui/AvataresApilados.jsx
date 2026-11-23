import Avatar from './Avatar'
import Icono from './Icono'
import { urlFotoUsuario } from '../../utils/usuarios'

const MAXIMO = 3

/**
 * Avatares superpuestos de un grupo: hasta 3 personas y "+N" con las que faltan (`total` = cantidad real de
 * personas). El conjunto lleva `nombre` como nombre accesible; cada avatar conserva el suyo.
 */
function AvataresApilados({ personas = [], total, nombre, tamanio = 'sm', className = '' }) {
  const visibles = personas.slice(0, MAXIMO)
  const resto = Math.max(0, (total ?? personas.length) - visibles.length)
  return (
    <span role="group" aria-label={nombre} className={`ui-avatares ui-avatares--${tamanio} ${className}`.trim()}>
      {visibles.length === 0 && (
        <span className="ui-avatares__vacio" aria-hidden="true">
          <Icono nombre="amigos" />
        </span>
      )}
      {visibles.map((p) => (
        <Avatar key={p.id} src={urlFotoUsuario(p)} nombre={p.nombre} tamanio={tamanio === 'md' ? 'md' : 'xs'} />
      ))}
      {resto > 0 && <span className="ui-avatares__mas">+{resto}</span>}
    </span>
  )
}

export default AvataresApilados
