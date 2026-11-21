import EstadoVacio from './EstadoVacio'

/**
 * Placeholder de perfil privado. Ranura lista para `red-social-privacidad`: este change NO lo monta en
 * ninguna página. `accion` tiene la forma de `EstadoVacio` (`{ texto, to | onClick }`), p. ej. el botón de solicitar.
 */
function PerfilBloqueado({ accion }) {
  return (
    <EstadoVacio
      icono="candado"
      texto="Esta cuenta es privada"
      detalle="Seguila para ver a dónde va, sus seguidores y a quién sigue."
      accion={accion}
    />
  )
}

export default PerfilBloqueado
