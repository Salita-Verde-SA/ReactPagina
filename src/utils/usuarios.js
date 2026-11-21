import { construirUrl } from '../services/api'

/** Nombre para mostrar: nombre y apellido si existen; si no, el username. */
export function nombreVisible(usuario) {
  return [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') || usuario?.username || ''
}

/** URL de la foto de perfil de un usuario, o undefined si no tiene una válida (el Avatar usa iniciales). */
export function urlFotoUsuario(usuario) {
  const foto = usuario?.fotoPerfil
  return foto && foto.trim() !== '' && foto !== 'null' ? construirUrl(`/usuarios/${usuario.id}/foto-perfil`) : undefined
}
