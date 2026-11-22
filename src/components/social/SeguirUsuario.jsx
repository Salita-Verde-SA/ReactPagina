import { useEffect, useRef } from 'react'
import BotonSeguir from '../ui/BotonSeguir'
import Boton from '../ui/Boton'
import BotonMensaje from '../chat/BotonMensaje'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import { useRelacion } from '../../hooks/useRelacion'
import { estadoBotonSeguir } from '../../utils/estadoBotonSeguir'
import { textoDeError } from '../../utils/textos'
import '../../css/ui/social.css'

/**
 * Botón de seguir conectado al servidor: estados de la tabla de D14, actualización optimista con reversión,
 * confirmación al dejar de seguir (con advertencia en cuentas privadas) y, si el otro me mandó una solicitud,
 * "Aceptar" / "Eliminar" además del botón de seguir.
 *
 * - `relacionInicial`: la relación que ya trae el perfil; sin ella se consulta `GET /usuarios/{id}/relacion`.
 * - `conMensaje`: agrega "Mensaje" solo si la relación es mutua (amigos).
 * - `mostrarRespuesta`: con `false` nunca muestra Aceptar/Eliminar (p. ej. en avisos de "nuevo seguidor" o "aceptó tu solicitud").
 * - `onDeltaSeguidores(delta)`: cuánto cambió el contador de seguidores del otro (para ajustar la pantalla).
 */
function SeguirUsuario({ usuarioId, nombre, relacionInicial, onDeltaSeguidores, mostrarRespuesta = true, conMensaje = false, className = '' }) {
  const confirmar = useConfirmar()
  const { avisar } = useToast()
  const { relacion, cargando, deltaSeguidores, seguir, dejarDeSeguir, aceptar, rechazar } = useRelacion(usuarioId, {
    inicial: relacionInicial,
    onError: (error) => avisar({ tipo: 'error', texto: textoDeError(error, 'No pudimos completar la acción. Probá de nuevo.') }),
  })

  const avisarDelta = useRef(onDeltaSeguidores)
  useEffect(() => {
    avisarDelta.current = onDeltaSeguidores
  })
  const anterior = useRef(0)
  useEffect(() => {
    if (deltaSeguidores !== anterior.current) {
      anterior.current = deltaSeguidores
      avisarDelta.current?.(deltaSeguidores)
    }
  }, [deltaSeguidores])

  if (!relacion) return <BotonSeguir estado="cargando" nombre={nombre} className={className} />

  const estado = estadoBotonSeguir(relacion, { cargando })

  const pedirDejarDeSeguir = async () => {
    const detalle = estado.advierteReSolicitud ? ' Vas a tener que volver a solicitarlo.' : ''
    const acepto = await confirmar({
      titulo: `¿Dejar de seguir a ${nombre}?`,
      mensaje: `Dejás de ver su actividad.${detalle}`,
      textoConfirmar: 'Dejar de seguir',
      destructivo: true,
    })
    if (acepto) dejarDeSeguir()
  }

  return (
    <div className={`ui-seguir-grupo ${className}`.trim()}>
      {mostrarRespuesta && estado.puedeResponder && estado.estado !== 'cargando' && (
        <>
          <Boton variante="primario" aria-label={`Aceptar solicitud de ${nombre}`} onClick={aceptar}>
            Aceptar
          </Boton>
          <Boton variante="secundario" aria-label={`Eliminar solicitud de ${nombre}`} onClick={rechazar}>
            Eliminar
          </Boton>
        </>
      )}
      <BotonSeguir
        estado={estado.estado}
        teSigue={estado.teSigue}
        nombre={nombre}
        onSeguir={seguir}
        onDejarDeSeguir={estado.confirma ? pedirDejarDeSeguir : dejarDeSeguir}
      />
      {conMensaje && relacion.mutuo && <BotonMensaje usuarioId={usuarioId} nombre={nombre} />}
    </div>
  )
}

export default SeguirUsuario
