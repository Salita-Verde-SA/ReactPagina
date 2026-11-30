import { fototecaInteraccionesTextos } from '../../utils/textos'
import BotonCircular from '../ui/BotonCircular'
import '../../css/paginas/perfil.css'
import '../../css/paginas/interaccionesFoto.css'

const T = fototecaInteraccionesTextos

/**
 * Acciones de la foto activa, a la derecha de la cápsula de la descripción: el corazón de "Me gusta" (`aria-pressed`,
 * relleno verde cuando está activo) y "Comentarios". Son controles sobre una capa flotante, así que van en vidrio. Un
 * tercero no ve ningún número; solo la dueña (`cantidad` definida) ve el conteo de me gusta junto al corazón, y
 * tocarlo abre "Les gustó". Con `cantidad` en 0 no hay lista que abrir.
 */
function AccionesFoto({ meGusta, cantidad, onMeGusta, onComentarios, onVerMeGusta, deshabilitado = false }) {
  const conConteo = typeof cantidad === 'number'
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
        {conConteo && cantidad > 0 && (
          <button type="button" className="perfil-visor__conteo" aria-label={T.lesGusto.abrir(cantidad)} onClick={onVerMeGusta}>
            {cantidad}
          </button>
        )}
      </div>
      <BotonCircular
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
