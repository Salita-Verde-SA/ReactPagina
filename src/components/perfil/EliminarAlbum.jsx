import { useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { tituloAlbum } from '../../utils/albumesFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import HojaDialogo from '../ui/HojaDialogo'
import '../../css/paginas/albumes.css'

const T = fototecaTextos.eliminarAlbum

/**
 * Eliminar un álbum. Vacío: una confirmación. Con fotos hay que elegir qué pasa con ellas: eliminarlas con el álbum
 * o moverlas a otro (la lista muestra los destinos con lugar suficiente; todo o nada). `albumes` son mis álbumes y
 * `maximoPorAlbum` el tope (30). `onEliminado()` recarga la Fototeca; un 409 se explica en la hoja.
 */
function EliminarAlbum({ album, albumes, maximoPorAlbum = 30, onEliminado, onCerrar }) {
  const cantidad = album.cantidad ?? 0
  const destinos = albumes.filter((a) => a.id !== album.id && (a.cantidad ?? 0) + cantidad <= maximoPorAlbum)
  const [modo, setModo] = useState('eliminar')
  const [destino, setDestino] = useState(destinos[0]?.id ?? '')
  const [eliminando, setEliminando] = useState(false)
  const [error, setError] = useState(null)

  const eliminar = async () => {
    setEliminando(true)
    setError(null)
    try {
      if (cantidad === 0) await FototecaService.eliminarAlbum(album.id)
      else if (modo === 'mover') await FototecaService.eliminarAlbum(album.id, { fotos: 'mover', destino })
      else await FototecaService.eliminarAlbum(album.id, { fotos: 'eliminar' })
      await onEliminado?.()
      onCerrar()
    } catch (e) {
      setError(e?.status === 409 ? T.errorEntran : textoDeError(e, T.errorEliminar))
      setEliminando(false)
    }
  }

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <div className="perfil-nuevo-album">
        <p className="perfil-nuevo-album__ayuda">{tituloAlbum(album)}</p>
        {cantidad === 0 ? (
          <p className="perfil-nuevo-album__ayuda">{T.mensajeVacio}</p>
        ) : (
          <fieldset className="perfil-eliminar__opciones" disabled={eliminando}>
            <legend className="perfil-nuevo-album__ayuda">{T.conFotos(cantidad)}</legend>
            <label className="perfil-eliminar__opcion">
              <input type="radio" name="que-hacer" checked={modo === 'eliminar'} onChange={() => setModo('eliminar')} />
              <span>{T.eliminarTodo}</span>
            </label>
            <label className="perfil-eliminar__opcion">
              <input type="radio" name="que-hacer" checked={modo === 'mover'} disabled={destinos.length === 0} onChange={() => setModo('mover')} />
              <span>{T.moverFotos}</span>
            </label>
            {modo === 'mover' && (
              <select className="ui-campo perfil-eliminar__destino" aria-label={T.destino} value={destino} onChange={(e) => setDestino(e.target.value)}>
                {destinos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {tituloAlbum(a)}
                  </option>
                ))}
              </select>
            )}
          </fieldset>
        )}
        {error && <Alerta variante="error">{error}</Alerta>}
        <div className="perfil-nuevo-album__acciones">
          <Boton variante="fantasma" onClick={onCerrar} disabled={eliminando}>
            {fototecaTextos.editarAlbum.cancelar}
          </Boton>
          <Boton variante="peligro" onClick={eliminar} disabled={eliminando || (modo === 'mover' && cantidad > 0 && !destino)}>
            {T.confirmar}
          </Boton>
        </div>
      </div>
    </HojaDialogo>
  )
}

export default EliminarAlbum
