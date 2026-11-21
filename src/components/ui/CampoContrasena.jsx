import { useState } from 'react'
import Campo from './Campo'
import BotonCircular from './BotonCircular'

/** Campo de contraseña con botón de mostrar/ocultar (`BotonCircular` con aria-pressed). */
function CampoContrasena({ icono = 'candado', ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <Campo
      {...props}
      icono={icono}
      type={visible ? 'text' : 'password'}
      accion={
        <BotonCircular
          etiqueta={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          icono={visible ? 'ojo-tachado' : 'ojo'}
          tamanio="sm"
          className="ui-circular--plano"
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        />
      }
    />
  )
}

export default CampoContrasena
