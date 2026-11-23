import { useSeguirLugar } from '../../hooks/useSeguirLugar'
import { seguirLugarTextos } from '../../utils/textos'
import Boton from '../ui/Boton'
import { useToast } from '../feedback/Toast'

/**
 * "Seguir / Siguiendo" de un lugar con el contador público de seguidores (solo el número: nunca quiénes). Con
 * sesión es optimista con reversión y Toast ante un error; sin sesión es un enlace al login que vuelve al lugar.
 * El estilo de botón (forma de perfil) lo da el contenedor de acciones de la página del lugar.
 */
function SeguirLugar({ lugarId, autenticado, seguidoresIniciales = 0 }) {
  const { avisar } = useToast()
  const { siguiendo, seguidores, cargando, alternar } = useSeguirLugar(lugarId, {
    activo: autenticado,
    seguidoresIniciales,
    onError: (_error, accion) =>
      avisar({ tipo: 'error', texto: accion === 'seguir' ? seguirLugarTextos.errorSeguir : seguirLugarTextos.errorDejar }),
  })

  return (
    <>
      {autenticado ? (
        <Boton variante="secundario" presionado={siguiendo} disabled={cargando} onClick={alternar}>
          {siguiendo ? seguirLugarTextos.siguiendo : seguirLugarTextos.seguir}
        </Boton>
      ) : (
        <Boton variante="secundario" to={`/login?redirect=${encodeURIComponent(`/lugar/${lugarId}`)}`}>
          {seguirLugarTextos.seguir}
        </Boton>
      )}
      <span className="ui-lugar-detalle__seguidores">{seguirLugarTextos.seguidores(seguidores)}</span>
    </>
  )
}

export default SeguirLugar
