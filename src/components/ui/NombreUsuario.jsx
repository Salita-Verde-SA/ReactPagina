import TickVerificado from './TickVerificado'

/**
 * Único punto de render de un nombre o @usuario de persona: el texto (`children`) con el tick de cuenta
 * verificada pegado a su derecha cuando `verificado` es true. Cada superficie lo usa en la línea donde aparece
 * el @usuario (o el nombre si es lo único que se muestra) para que ningún lugar se quede sin tick.
 */
function NombreUsuario({ children, verificado = false, tamanio = 'sm', className = '', ...resto }) {
  return (
    <span className={`ui-nombre-usuario ${className}`.trim()} {...resto}>
      <span className="ui-nombre-usuario__texto">{children}</span>
      {verificado === true && <TickVerificado tamanio={tamanio} />}
    </span>
  )
}

export default NombreUsuario
