import { Link } from 'react-router-dom'
import EventoCard from '../EventoCard'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Carrusel from '../ui/Carrusel'
import EstadoVacio from '../ui/EstadoVacio'
import Icono from '../ui/Icono'
import SeccionCabecera from '../ui/SeccionCabecera'
import { perfilSecciones } from '../../utils/textos'
import { useMasPaginas } from './useMasPaginas'
import '../../css/paginas/inicio.css'
import '../../css/paginas/perfil.css'

const claveEvento = (item) => item.publicacion.id

/**
 * Sección de eventos del perfil (Próximas salidas, Fui, Salidas que me gustan): una fila de tarjetas con scroll
 * horizontal. `items` = `{ publicacion, oculta }` ya filtrados por el servidor; en el perfil propio las ocultas
 * llevan candado, y los de "Fui" con `albumId` (un álbum con fotos de esa salida que el visor puede ver) suman "Ver fotos" hacia `{perfilBase}?album=` (`/perfil` o `/perfil/{usuario}`). El "Ver más" del final agrega la página siguiente (`cargarMas(pagina)`). Vacía: pista accionable
 * en el perfil propio y nada en el ajeno.
 */
function SeccionEventosPerfil({ titulo, items, hayMas = false, propia = false, vacio, cargarMas, icono = 'calendario', perfilBase = '/perfil' }) {
  const mas = useMasPaginas(hayMas, cargarMas, claveEvento)
  const todos = mas.combinar(items)

  if (todos.length === 0) {
    if (!propia) return null
    return (
      <section className="ui-seccion perfil-seccion-vacia">
        <SeccionCabecera titulo={titulo} />
        <EstadoVacio icono={icono} texto={vacio?.texto} accion={vacio?.accion ? { texto: vacio.accion, to: vacio.to, variante: 'secundario' } : undefined} />
      </section>
    )
  }

  return (
    <Carrusel titulo={titulo} className="ui-perfil-fila">
      {todos.map(({ publicacion, oculta, albumId }) => (
        <div key={publicacion.id} className="ui-perfil-fila__item">
          <EventoCard evento={publicacion} variante="horizontal" />
          {propia && oculta && (
            <span role="img" aria-label={perfilSecciones.candado} className="ui-actividad__candado">
              <Icono nombre="candado" tamanio={14} />
            </span>
          )}
          {albumId && (
            <Link className="ui-perfil-fila__fotos" to={`${perfilBase}?album=${encodeURIComponent(albumId)}`}>
              <Icono nombre="imagen" />
              {perfilSecciones.verFotos}
            </Link>
          )}
        </div>
      ))}
      {mas.hayMas && (
        <div className="ui-perfil-fila__mas">
          {mas.error && <Alerta variante="error">{perfilSecciones.errorCarga}</Alerta>}
          <Boton onClick={mas.verMas} disabled={mas.cargando}>
            {perfilSecciones.verMas}
          </Boton>
        </div>
      )}
    </Carrusel>
  )
}

export default SeccionEventosPerfil
