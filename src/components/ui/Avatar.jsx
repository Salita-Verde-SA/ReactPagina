import { useState } from 'react'
import Icono from './Icono'
import { iniciales } from '../../utils/iniciales'

/**
 * Avatar circular: foto con `alt` o, si no hay foto o falla la carga, las iniciales del nombre
 * (sin nombre, el ícono de usuario). Tamaños: xs 26, sm 36, md 48, lg 96, xl 128 px.
 */
function Avatar({ src, nombre, tamanio = 'md', className = '' }) {
  // Se recuerda qué src falló: si cambia el src se vuelve a intentar con la imagen.
  const [srcFallido, setSrcFallido] = useState(null)
  const clase = `ui-avatar ui-avatar--${tamanio} ${className}`.trim()

  if (src && src !== srcFallido) {
    return <img src={src} alt={nombre ?? ''} className={clase} onError={() => setSrcFallido(src)} />
  }

  const letras = iniciales(nombre)
  return (
    <span role="img" aria-label={nombre?.trim() || 'Usuario'} className={`${clase} ui-avatar--iniciales`}>
      {letras ? <span aria-hidden="true">{letras}</span> : <Icono nombre="usuario" />}
    </span>
  )
}

export default Avatar
