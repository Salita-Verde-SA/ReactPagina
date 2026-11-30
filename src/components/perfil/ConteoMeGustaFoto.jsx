import { fototecaInteraccionesTextos } from '../../utils/textos'
import Icono from '../ui/Icono'
import '../../css/paginas/interaccionesFoto.css'

const T = fototecaInteraccionesTextos.lesGusto

/**
 * Total de me gusta de la foto activa: píldora de vidrio "♡ 24" arriba a la izquierda de la tarjeta (mismo estilo que el
 * chip de quien la subió). Lo ve cualquiera que vea la foto; la lista de quiénes es solo de la dueña, que lo toca para
 * abrirla (`onAbrir`). Para los demás es texto, no un control. Con 0 no se dibuja.
 */
function ConteoMeGustaFoto({ cantidad, onAbrir }) {
  if (!cantidad || cantidad < 1) return null
  const contenido = (
    <>
      <Icono nombre="corazon" />
      <span aria-hidden={onAbrir ? undefined : 'true'}>{cantidad}</span>
    </>
  )
  if (onAbrir) {
    return (
      <button type="button" className="perfil-visor__total" aria-label={T.abrir(cantidad)} onClick={onAbrir}>
        {contenido}
      </button>
    )
  }
  return (
    <span className="perfil-visor__total">
      {contenido}
      <span className="solo-lectores">{T.total(cantidad)}</span>
    </span>
  )
}

export default ConteoMeGustaFoto
