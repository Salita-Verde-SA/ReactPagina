import { fototecaInteraccionesTextos } from '../../utils/textos'
import Icono from '../ui/Icono'
import '../../css/paginas/interaccionesFoto.css'

const T = fototecaInteraccionesTextos.conteoComentarios

/**
 * Cantidad de comentarios que ve esta persona, junto al total de me gusta arriba de la foto: ícono de comentarios y
 * número en texto blanco, sin cápsula. El número ya viene filtrado por lector desde el servidor (siempre coincide con
 * la lista). Tocarlo abre los comentarios. Con 0 no se dibuja.
 */
function ConteoComentariosFoto({ cantidad, onAbrir }) {
  if (!cantidad || cantidad < 1) return null
  return (
    <button type="button" className="perfil-visor__total" aria-label={T.abrir(cantidad)} onClick={onAbrir}>
      <Icono nombre="chat" />
      <span aria-hidden="true">{cantidad}</span>
    </button>
  )
}

export default ConteoComentariosFoto
