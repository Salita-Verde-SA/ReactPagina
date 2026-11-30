import { useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { fechaCorta, tituloAlbum } from '../../utils/albumesFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import ListaSalidas from './ListaSalidas'
import '../../css/paginas/albumes.css'

const T = fototecaTextos.subir
const TN = fototecaTextos.nuevoAlbum
const TITULO_MAXIMO = 40

/**
 * Primer paso de "Agregar fotos": "¿De qué salida son?". Primero las salidas sugeridas (si ya tienen álbum se
 * reutiliza), después mis álbumes con lugar libre (los llenos, deshabilitados) y por último "Nuevo álbum" con título.
 * Elegir una salida sin álbum lo crea (`POST /albumes`, idempotente). `onElegido(album, { oculta })` entrega el álbum
 * (con `id`, `titulo`, `cantidad`) y si la asistencia de esa salida está oculta, para avisar quién lo verá.
 */
function ElegirAlbum({ albumes, maximoPorAlbum = 30, onElegido, onCerrar }) {
  const [trabajando, setTrabajando] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [error, setError] = useState(null)

  const crear = async (cuerpo, oculta) => {
    setTrabajando(true)
    setError(null)
    try {
      const album = await FototecaService.crearAlbum(cuerpo)
      onElegido(album, { oculta })
    } catch (e) {
      setError(textoDeError(e, TN.errorCrear))
      setTrabajando(false)
    }
  }

  const elegirSalida = (salida) => {
    const existente = salida.albumId ? albumes.find((a) => a.id === salida.albumId) : null
    if (existente) onElegido(existente, { oculta: salida.oculta })
    else crear({ publicacionId: salida.publicacionId }, salida.oculta)
  }

  const nuevo = titulo.trim()
  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <div className="perfil-nuevo-album">
        <h3 className="perfil-nuevo-album__subtitulo">{T.elegirAlbum}</h3>
        <p className="perfil-nuevo-album__ayuda">{T.ayudaElegirAlbum}</p>

        <h3 className="perfil-nuevo-album__subtitulo">{T.salidasSugeridas}</h3>
        <ListaSalidas onElegir={elegirSalida} deshabilitado={trabajando} />

        {albumes.length > 0 && (
          <>
            <h3 className="perfil-nuevo-album__subtitulo">{T.tusAlbumes}</h3>
            <ul className="perfil-mover__lista" aria-label={T.tusAlbumes}>
              {albumes.map((a) => {
                const lleno = (a.cantidad ?? 0) >= maximoPorAlbum
                return (
                  <li key={a.id}>
                    <button type="button" className="perfil-mover__fila" disabled={trabajando || lleno} onClick={() => onElegido(a, { oculta: a.estado === 'OCULTO_POR_ASISTENCIA' })}>
                      <span className="perfil-mover__icono" aria-hidden="true">
                        <Icono nombre="imagen" />
                      </span>
                      <span className="perfil-mover__nombre">{tituloAlbum(a)}</span>
                      <span className="perfil-mover__lugares">{lleno ? T.albumLleno : [fechaCorta(a.fecha), `${a.cantidad ?? 0}/${maximoPorAlbum}`].filter(Boolean).join(' · ')}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        <h3 className="perfil-nuevo-album__subtitulo">{T.nuevoAlbum}</h3>
        <div className="perfil-nuevo-album__campo">
          <Campo etiqueta={TN.campoTitulo} value={titulo} maxLength={TITULO_MAXIMO} placeholder={TN.placeholderTitulo} disabled={trabajando} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        {error && <Alerta variante="error">{error}</Alerta>}
        <div className="perfil-nuevo-album__acciones">
          <Boton variante="fantasma" onClick={onCerrar}>
            {T.cancelar}
          </Boton>
          <Boton variante="primario" disabled={trabajando || !nuevo} onClick={() => crear({ titulo: nuevo }, false)}>
            {T.seguir}
          </Boton>
        </div>
      </div>
    </HojaDialogo>
  )
}

export default ElegirAlbum
