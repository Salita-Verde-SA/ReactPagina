import Boton from './Boton'
import Icono from './Icono'
import Spinner from './Spinner'

/**
 * Acción principal de las páginas de auth: tecla oscura en relieve con el texto en verde y una ficha verde con
 * chevron. `cargando` la deshabilita, muestra un spinner y `textoCargando` en lugar de los hijos.
 */
function BotonSalida({ cargando = false, textoCargando, disabled, className = '', children, ...resto }) {
  return (
    <Boton
      variante="primario"
      className={`ui-boton--salida ${className}`.trim()}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...resto}
    >
      <span className="ui-boton__texto">
        {cargando && <Spinner decorativo tamanio="sm" />}
        {cargando ? textoCargando ?? children : children}
      </span>
      <span className="ui-boton__disco" aria-hidden="true">
        <Icono nombre="chevron" />
      </span>
    </Boton>
  )
}

export default BotonSalida
