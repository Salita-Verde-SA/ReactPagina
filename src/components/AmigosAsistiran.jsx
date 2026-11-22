import Avatar from './ui/Avatar'
import { nombreVisible, urlFotoUsuario } from '../utils/usuarios'

const LIMITE = 5

/** Etiqueta accesible con solo los amigos visibles: "Van Ana, Beto y Caro" / "Van Ana, Beto y 6 más". */
function etiqueta(visibles, total) {
  const nombres = visibles.map(nombreVisible).filter(Boolean)
  if (nombres.length === 0) return undefined
  const resto = total - visibles.length
  const lista = resto > 0
    ? `${nombres.join(', ')} y ${resto} más`
    : nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres[0]
  return `${total === 1 ? 'Va' : 'Van'} ${lista}`
}

/**
 * Pila de avatares de amigos que van (hasta 5 + burbuja "+N"). Recibe tarjetas de usuario de la API (el servidor
 * ya filtró por privacidad). `total` es la cantidad real de amigos (puede superar las tarjetas recibidas).
 */
function AmigosAsistiran({ amigos = [], total }) {
  const cantidad = Math.max(total ?? amigos.length, amigos.length)
  const visibles = amigos.slice(0, LIMITE)
  const ocultos = cantidad - visibles.length
  return (
    <div className="Amigos-que-asistiran" role="group" aria-label={etiqueta(visibles, cantidad)}>
      {visibles.map((amigo) => (
        <Avatar key={amigo.id} src={urlFotoUsuario(amigo)} nombre={nombreVisible(amigo)} tamanio="xs" estado={amigo.estadoActividad} />
      ))}
      {ocultos > 0 && <div className="circulo-amigos-adicionales" aria-hidden="true">+{ocultos}</div>}
    </div>
  )
}

export default AmigosAsistiran
