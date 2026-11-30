import { InteraccionesFotoService } from '../../services/interaccionesFotoService'
import { usePaginada } from '../../hooks/usePaginada'
import { fototecaInteraccionesTextos, textoDeError } from '../../utils/textos'
import { urlFotoUsuario } from '../../utils/usuarios'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Esqueleto from '../ui/Esqueleto'
import EstadoVacio from '../ui/EstadoVacio'
import FilaUsuario from '../ui/FilaUsuario'
import HojaDialogo from '../ui/HojaDialogo'
import '../../css/paginas/interaccionesFoto.css'

const T = fototecaInteraccionesTextos.lesGusto
const POR_PAGINA = 20

/**
 * "Les gustó": quiénes le dieron me gusta a una foto. Solo la dueña la abre (el servidor responde 404 a cualquier
 * otro y ya omite a las cuentas inactivas o bloqueadas). Paginada con "Ver más".
 */
function HojaMeGustaFoto({ duenioId, fotoId, onCerrar }) {
  const { items, cargando, cargandoMas, error, hayMas, verMas, reintentar } = usePaginada(
    (pagina) => InteraccionesFotoService.personasMeGusta(duenioId, fotoId, { page: pagina, size: POR_PAGINA }),
    `${duenioId}/${fotoId}`
  )

  let cuerpo
  if (cargando) {
    cuerpo = <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />
  } else if (error) {
    cuerpo = (
      <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
        {textoDeError(error, T.error)}
      </Alerta>
    )
  } else if (items.length === 0) {
    cuerpo = <EstadoVacio icono="corazon" texto={T.vacio} />
  } else {
    cuerpo = (
      <>
        <ul className="perfil-megusta__lista">
          {items.map((p) => (
            <li key={p.id}>
              <FilaUsuario nombre={p.nombre || p.username} username={p.username} foto={urlFotoUsuario(p)} verificado={p.verificado === true} to={`/perfil/${p.username}`} />
            </li>
          ))}
        </ul>
        {hayMas && (
          <Boton variante="secundario" onClick={verMas} disabled={cargandoMas} aria-busy={cargandoMas}>
            {T.verMas}
          </Boton>
        )}
      </>
    )
  }

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      {cuerpo}
    </HojaDialogo>
  )
}

export default HojaMeGustaFoto
