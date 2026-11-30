import { usePaginada } from '../../hooks/usePaginada'
import { FototecaService } from '../../services/fototecaService'
import { fechaCorta } from '../../utils/albumesFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Esqueleto from '../ui/Esqueleto'
import Icono from '../ui/Icono'
import '../../css/paginas/albumes.css'

const T = fototecaTextos.nuevoAlbum
const TAMANIO = 12

/**
 * Mis salidas (asistencias de hoy o anteriores) para vincular un álbum: una fila por salida con su nombre, el lugar y
 * la fecha corta; las que ya tienen álbum se avisan ("Ya tiene álbum") pero se pueden elegir (el servidor devuelve el
 * existente) y las que tienen la asistencia oculta llevan el candado. `onElegir(salida)` recibe `{ publicacionId,
 * titulo, fechaEvento, lugarNombre, portada, oculta, albumId }`. "Ver más" trae la página siguiente. `excluir` son
 * ids de publicación que no se ofrecen (p. ej. la salida ya vinculada).
 */
function ListaSalidas({ onElegir, excluir = [], deshabilitado = false }) {
  const salidas = usePaginada((pagina) => FototecaService.salidas({ page: pagina, size: TAMANIO }), 'salidas')

  if (salidas.cargando) return <Esqueleto variante="tarjeta" lineas={2} etiqueta="Cargando tus salidas…" />
  if (salidas.error && salidas.items.length === 0) {
    return <Alerta variante="error">{textoDeError(salidas.error, T.errorCrear)}</Alerta>
  }
  const visibles = salidas.items.filter((s) => !excluir.includes(s.publicacionId))
  if (visibles.length === 0) return <p className="perfil-salidas__vacio">{T.sinSalidas}</p>

  return (
    <div className="perfil-salidas">
      <ul className="perfil-salidas__lista" aria-label={T.salidas}>
        {visibles.map((s) => (
          <li key={s.publicacionId}>
            <button type="button" className="perfil-salidas__fila" disabled={deshabilitado} onClick={() => onElegir(s)}>
              <span className="perfil-salidas__icono" aria-hidden="true">
                <Icono nombre="calendario" />
              </span>
              <span className="perfil-salidas__textos">
                <strong>{s.titulo}</strong>
                <span>{[s.lugarNombre, fechaCorta(s.fechaEvento)].filter(Boolean).join(' · ')}</span>
              </span>
              {s.albumId && <span className="perfil-salidas__marca">{T.yaTieneAlbum}</span>}
              {s.oculta && (
                <span role="img" aria-label={fototecaTextos.album.avisoCorto} className="perfil-salidas__candado">
                  <Icono nombre="candado" />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {salidas.hayMas && (
        <Boton onClick={salidas.verMas} disabled={salidas.cargandoMas}>
          Ver más salidas
        </Boton>
      )}
    </div>
  )
}

export default ListaSalidas
