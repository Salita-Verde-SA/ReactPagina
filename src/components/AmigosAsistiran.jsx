import Avatar from './ui/Avatar'
import { nombreVisible, urlFotoUsuario } from '../utils/usuarios'

const LIMITE = 4

/** Etiqueta accesible: "Vale, Tomi y 2 más van". */
function etiqueta(amigos, total) {
  const nombres = amigos.map(nombreVisible).filter(Boolean)
  if (nombres.length === 0) return undefined
  const visibles = nombres.slice(0, 2)
  const resto = total - visibles.length
  let lista = visibles[0]
  if (resto > 0) lista = `${visibles.join(', ')} y ${resto} más`
  else if (visibles.length > 1) lista = `${visibles[0]} y ${visibles[1]}`
  return `${lista} ${total === 1 ? 'va' : 'van'}`
}

/**
 * Pila de avatares de amigos que van (hasta 4 + burbuja "+N"). Recibe tarjetas de usuario de la API (el servidor
 * ya filtró por privacidad). `total` es la cantidad real de amigos (puede superar las tarjetas recibidas).
 */
function AmigosAsistiran({ amigos = [], total }) {
  const cantidad = Math.max(total ?? amigos.length, amigos.length)
  const visibles = amigos.slice(0, LIMITE)
  const ocultos = cantidad - visibles.length
  return (
    <div className="Amigos-que-asistiran" role="group" aria-label={etiqueta(amigos, cantidad)}>
      {visibles.map((amigo) => (
        <Avatar key={amigo.id} src={urlFotoUsuario(amigo)} nombre={nombreVisible(amigo)} tamanio="xs" estado={amigo.estadoActividad} />
      ))}
      {ocultos > 0 && <div className="circulo-amigos-adicionales" aria-hidden="true">+{ocultos}</div>}
    </div>
  )
}

export default AmigosAsistiran
