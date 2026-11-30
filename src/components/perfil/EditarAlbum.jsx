import { useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import HojaDialogo from '../ui/HojaDialogo'
import ListaSalidas from './ListaSalidas'
import '../../css/paginas/albumes.css'

const T = fototecaTextos.editarAlbum
const TITULO_MAXIMO = 40

/**
 * Hoja "Editar álbum": cambia el título y la salida (vincular a una de mis salidas o quitarla). Solo manda al servidor
 * lo que cambió (`PATCH /albumes/{id}`); quitar la salida exige un título (si no tiene, parte del nombre del evento).
 * Un 409 (esa salida ya tiene otro álbum tuyo) o un 400 se explican en la hoja. `onGuardado(album)` recibe el álbum
 * actualizado y la hoja se cierra. El campo es de 16 px y nunca más ancho que la pantalla.
 */
function EditarAlbum({ album, onGuardado, onCerrar }) {
  const [titulo, setTitulo] = useState(album.titulo ?? '')
  const [salida, setSalida] = useState(album.salida ? { publicacionId: album.salida.publicacionId, titulo: album.salida.titulo } : null)
  const [eligiendo, setEligiendo] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  const desvincular = () => {
    if (!titulo.trim() && salida?.titulo) setTitulo(salida.titulo.slice(0, TITULO_MAXIMO))
    setSalida(null)
  }

  const guardar = async (evento) => {
    evento?.preventDefault()
    const limpio = titulo.trim()
    if (!salida && !limpio) {
      setError(T.errorTitulo)
      return
    }
    const campos = {}
    if (limpio !== (album.titulo ?? '')) campos.titulo = limpio
    if ((salida?.publicacionId ?? null) !== (album.salida?.publicacionId ?? null)) campos.publicacionId = salida?.publicacionId ?? null
    if (Object.keys(campos).length === 0) {
      onCerrar()
      return
    }
    setGuardando(true)
    setError(null)
    try {
      const actualizado = await FototecaService.editarAlbum(album.id, campos)
      await onGuardado?.(actualizado)
      onCerrar()
    } catch (e) {
      setError(e?.status === 409 ? T.errorUsada : textoDeError(e, T.errorGuardar))
      setGuardando(false)
    }
  }

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <form className="perfil-nuevo-album" onSubmit={guardar}>
        <div className="perfil-nuevo-album__campo">
          <Campo etiqueta={T.campoTitulo} value={titulo} maxLength={TITULO_MAXIMO} disabled={guardando} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <h3 className="perfil-nuevo-album__subtitulo">{T.salida}</h3>
        {salida ? (
          <p className="perfil-nuevo-album__ayuda">
            <strong>{salida.titulo}</strong>{' '}
            <button type="button" className="ui-seccion-cabecera__accion" onClick={desvincular} disabled={guardando}>
              {T.desvincular}
            </button>
          </p>
        ) : eligiendo ? (
          <ListaSalidas
            deshabilitado={guardando}
            onElegir={(s) => {
              setSalida({ publicacionId: s.publicacionId, titulo: s.titulo })
              setEligiendo(false)
            }}
          />
        ) : (
          <p className="perfil-nuevo-album__ayuda">
            {T.sinSalida}{' '}
            <button type="button" className="ui-seccion-cabecera__accion" onClick={() => setEligiendo(true)} disabled={guardando}>
              {T.vincular}
            </button>
          </p>
        )}
        {error && <Alerta variante="error">{error}</Alerta>}
        <div className="perfil-nuevo-album__acciones">
          <Boton variante="fantasma" onClick={onCerrar} disabled={guardando}>
            {T.cancelar}
          </Boton>
          <Boton variante="primario" type="submit" disabled={guardando}>
            {guardando ? T.guardando : T.guardar}
          </Boton>
        </div>
      </form>
    </HojaDialogo>
  )
}

export default EditarAlbum
