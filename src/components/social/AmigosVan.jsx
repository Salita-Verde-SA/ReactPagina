import { useEffect, useState } from 'react'
import { AsistenciaService } from '../../services/asistenciaService'
import { usePaginada } from '../../hooks/usePaginada'
import AmigosAsistiran from '../AmigosAsistiran'
import Boton from '../ui/Boton'
import HojaDialogo from '../ui/HojaDialogo'
import TarjetaUsuario from './TarjetaUsuario'
import '../../css/ui/social.css'

const TAMANIO_PILA = 5
const TAMANIO_LISTA = 20

/** Lista completa de amigos que van (se pide al abrir la hoja). */
function ListaAmigosVan({ eventoId, onCerrar }) {
  const { items, cargando, cargandoMas, error, hayMas, verMas, reintentar } = usePaginada(
    (pagina) => AsistenciaService.amigosVan(eventoId, { page: pagina, size: TAMANIO_LISTA }),
    eventoId
  )
  return (
    <HojaDialogo titulo="Amigos que van" onCerrar={onCerrar}>
      {cargando && <p className="perfil-vacio">Cargando…</p>}
      {error && (
        <div role="alert" className="ui-amigos-van__error">
          <p>No pudimos cargar la lista.</p>
          <Boton onClick={reintentar}>Reintentar</Boton>
        </div>
      )}
      <ul className="ui-amigos-van__lista">
        {items.map((amigo) => (
          <li key={amigo.id}>
            <TarjetaUsuario usuario={amigo} />
          </li>
        ))}
      </ul>
      {hayMas && (
        <Boton onClick={verMas} disabled={cargandoMas}>
          Ver más
        </Boton>
      )}
    </HojaDialogo>
  )
}

/**
 * "N amigos van": pila de avatares y total de los amigos (seguimiento mutuo) cuya asistencia puedo ver; el servidor
 * ya filtró por privacidad y por "ocultar de mi actividad". Sin amigos (o ante un error) no muestra nada.
 */
function AmigosVan({ eventoId }) {
  const [datos, setDatos] = useState(null)
  const [abierta, setAbierta] = useState(false)

  useEffect(() => {
    const controlador = new AbortController()
    setDatos(null)
    AsistenciaService.amigosVan(eventoId, { size: TAMANIO_PILA }, { signal: controlador.signal })
      .then((pagina) => !controlador.signal.aborted && setDatos(pagina))
      .catch(() => !controlador.signal.aborted && setDatos(null))
    return () => controlador.abort()
  }, [eventoId])

  const total = datos?.totalElementos ?? 0
  if (!datos || total === 0) return null

  return (
    <>
      <button type="button" className="ui-amigos-van" aria-haspopup="dialog" onClick={() => setAbierta(true)}>
        <span aria-hidden="true">
          <AmigosAsistiran amigos={datos.contenido} total={total} />
        </span>
        <span className="ui-amigos-van__texto">
          {total} {total === 1 ? 'amigo va' : 'amigos van'}
        </span>
      </button>
      {abierta && <ListaAmigosVan eventoId={eventoId} onCerrar={() => setAbierta(false)} />}
    </>
  )
}

export default AmigosVan
