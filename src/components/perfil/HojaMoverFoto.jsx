import { useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { tituloAlbum } from '../../utils/albumesFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import '../../css/paginas/albumes.css'

const T = fototecaTextos.moverFoto

/**
 * Hoja "Mover a otro álbum": lista los álbumes propios menos el actual con cuántos lugares les quedan (los llenos,
 * deshabilitados y marcados "Lleno"). Elegir uno llama `PUT /fotos/{id}/album`; si sale bien avisa con
 * `onMovida(albumDestino)` y se cierra; un 409 (se llenó mientras tanto) o cualquier error queda en la hoja con el
 * motivo. `foto` es la foto a mover, `albumes` los resúmenes propios y `maximoPorAlbum` el tope (30).
 */
function HojaMoverFoto({ foto, albumes, albumActualId, maximoPorAlbum = 30, onMovida, onCerrar }) {
  const [moviendo, setMoviendo] = useState(false)
  const [error, setError] = useState(null)
  const otros = albumes.filter((a) => a.id !== albumActualId)

  const mover = async (album) => {
    setMoviendo(true)
    setError(null)
    try {
      await FototecaService.moverFoto(foto.id, album.id)
      await onMovida?.(album)
      onCerrar()
    } catch (e) {
      setError(e?.status === 409 ? T.errorLleno : textoDeError(e, T.errorMover))
      setMoviendo(false)
    }
  }

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <div className="perfil-mover">
        <p className="perfil-mover__ayuda">{otros.length === 0 ? T.sinOtros : T.ayuda}</p>
        <ul className="perfil-mover__lista">
          {otros.map((a) => {
            const libres = maximoPorAlbum - (a.cantidad ?? 0)
            const nombre = tituloAlbum(a)
            return (
              <li key={a.id}>
                <button type="button" className="perfil-mover__fila" disabled={moviendo || libres <= 0} aria-label={T.elegir(nombre)} onClick={() => mover(a)}>
                  <span className="perfil-mover__icono" aria-hidden="true">
                    <Icono nombre="imagen" />
                  </span>
                  <span className="perfil-mover__nombre">{nombre}</span>
                  <span className="perfil-mover__lugares">{libres <= 0 ? T.lleno : T.libres(libres)}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {error && <Alerta variante="error">{error}</Alerta>}
      </div>
    </HojaDialogo>
  )
}

export default HojaMoverFoto
