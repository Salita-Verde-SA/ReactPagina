import { useState } from 'react'
import Icono from './Icono'
import { iniciales } from '../../utils/iniciales'
import { textoEstadoActividad } from '../../utils/estadoActividad'

/**
 * Avatar circular: foto con `alt` o, si no hay foto o falla la carga, las iniciales del nombre
 * (sin nombre, el ícono de usuario). Tamaños: xs 26, sm 36, md 48, lg 96, xl 128 px.
 *
 * `estado` (opcional, lo calcula el servidor): `{ enLinea, inactivoDesde }`. En línea dibuja un punto verde con
 * anillo del color de fondo; con `inactivoDesde` ("1D", "2W", "3M", "1Y") una píldora con ese código. Ambos
 * llevan texto para lectores de pantalla. Sin estado visible no se dibuja nada.
 */
function Avatar({ src, nombre, tamanio = 'md', estado, className = '' }) {
  // Se recuerda qué src falló: si cambia el src se vuelve a intentar con la imagen.
  const [srcFallido, setSrcFallido] = useState(null)
  const clase = `ui-avatar ui-avatar--${tamanio} ${className}`.trim()

  let avatar
  if (src && src !== srcFallido) {
    avatar = <img src={src} alt={nombre ?? ''} className={clase} onError={() => setSrcFallido(src)} />
  } else {
    const letras = iniciales(nombre)
    avatar = (
      <span role="img" aria-label={nombre?.trim() || 'Usuario'} className={`${clase} ui-avatar--iniciales`}>
        {letras ? <span aria-hidden="true">{letras}</span> : <Icono nombre="usuario" />}
      </span>
    )
  }

  const texto = textoEstadoActividad(estado)
  if (!texto) return avatar

  return (
    <span className={`ui-avatar-estado ui-avatar-estado--${tamanio}`}>
      {avatar}
      {estado.enLinea ? (
        <span className="ui-avatar__estado ui-avatar__estado--en-linea" aria-hidden="true" />
      ) : (
        <span className="ui-avatar__estado ui-avatar__estado--inactivo" aria-hidden="true">
          {estado.inactivoDesde}
        </span>
      )}
      <span className="solo-lectores">{texto}</span>
    </span>
  )
}

export default Avatar
