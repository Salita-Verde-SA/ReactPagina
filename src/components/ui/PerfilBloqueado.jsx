import EstadoVacio from './EstadoVacio'

/**
 * Placeholder de perfil privado. Ranura lista para `red-social-privacidad`: este change NO lo monta en
 * ninguna página. `accion` tiene la forma de `EstadoVacio` (`{ texto, to | onClick }`), p. ej. el botón de solicitar.
 */
function PerfilBloqueado({ nombre, accion }) {
  const quien = nombre ? `a ${nombre}` : 'esta cuenta'
  return (
    <EstadoVacio
      icono="candado"
      texto="Esta cuenta es privada"
      detalle={`Seguí ${quien} para ver sus eventos y su actividad.`}
      accion={accion}
    />
  )
}

export default PerfilBloqueado
