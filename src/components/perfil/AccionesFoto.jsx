import { fototecaInteraccionesTextos } from '../../utils/textos'
import BotonCircular from '../ui/BotonCircular'
import '../../css/paginas/perfil.css'
import '../../css/paginas/interaccionesFoto.css'

const T = fototecaInteraccionesTextos

/**
 * Acciones de la foto activa, a la derecha de la cápsula de la descripción: el corazón de "Me gusta" (`aria-pressed`,
 * relleno verde cuando está activo) y "Comentarios". Son controles sobre una capa flotante, así que van en vidrio. El
 * total de me gusta ya no va acá: vive arriba a la izquierda de la foto (`ConteoMeGustaFoto`).
 */
function AccionesFoto({ meGusta, onMeGusta, onComentarios, refComentarios, deshabilitado = false }) {
  return (
    <div className="perfil-visor__acciones">
      <div className="perfil-visor__acciones-grupo">
        <BotonCircular
          etiqueta={meGusta ? T.quitarMeGusta : T.meGusta}
          icono="corazon"
          tamanio="sm"
          aria-pressed={meGusta}
          disabled={deshabilitado}
          className={`perfil-visor__accion${meGusta ? ' perfil-visor__accion--activa' : ''}`}
          onClick={onMeGusta}
        />
      </div>
      <BotonCircular
        ref={refComentarios}
        etiqueta={T.comentarios}
        icono="chat"
        tamanio="sm"
        disabled={deshabilitado}
        className="perfil-visor__accion"
        onClick={onComentarios}
      />
    </div>
  )
}

export default AccionesFoto
