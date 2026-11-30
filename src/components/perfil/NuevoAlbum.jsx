import { useEffect, useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { tituloAlbum } from '../../utils/albumesFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import ListaSalidas from './ListaSalidas'
import '../../css/paginas/albumes.css'

const T = fototecaTextos.nuevoAlbum
const TITULO_MAXIMO = 40
const PASOS = 3

/** Todas las fotos de mis álbumes (una consulta por álbum con fotos), cada una con el álbum de origen. */
async function cargarFotosPropias(albumes) {
  const detalles = await Promise.all(albumes.filter((a) => a.cantidad > 0).map((a) => FototecaService.albumPropio(a.id)))
  return detalles.flatMap((d) => (d?.fotos ?? []).map((f) => ({ ...f, albumNombre: tituloAlbum(d) })))
}

/**
 * Armar un book, en tres pasos dentro de una hoja: (1) la salida (`ListaSalidas`) o un título libre; (2) las fotos que
 * ya subiste a otros álbumes (multiselección con contador, hasta `maximoPorAlbum`); (3) la portada entre las
 * elegidas. "Crear álbum" crea el álbum (`POST /albumes`: si esa salida ya tenía uno, se reutiliza), mueve las fotos
 * elegidas una por una (`PUT /fotos/{id}/album`), fija la portada y avisa con `onCreado(album, { entraron, total },
 * { subir })`. "Subir fotos nuevas" hace lo mismo pero pide al padre abrir la subida en ese álbum. Los errores
 * parciales no pierden el álbum: se informa cuántas entraron.
 */
function NuevoAlbum({ albumes, maximoPorAlbum = 30, onCreado, onCerrar }) {
  const [paso, setPaso] = useState(1)
  const [salida, setSalida] = useState(null)
  const [titulo, setTitulo] = useState('')
  const [fotos, setFotos] = useState(null) // null = cargando
  const [elegidas, setElegidas] = useState([])
  const [portada, setPortada] = useState(null)
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (paso !== 2 || fotos !== null) return undefined
    let vigente = true
    cargarFotosPropias(albumes)
      .then((lista) => vigente && setFotos(lista))
      .catch((e) => {
        if (!vigente) return
        setFotos([])
        setError(textoDeError(e, T.errorMover))
      })
    return () => {
      vigente = false
    }
  }, [paso, fotos, albumes])

  const tituloLimpio = titulo.trim()
  const puedeSeguir = Boolean(salida) || tituloLimpio.length > 0
  const alternar = (foto) =>
    setElegidas((actual) => {
      if (actual.some((f) => f.id === foto.id)) return actual.filter((f) => f.id !== foto.id)
      return actual.length >= maximoPorAlbum ? actual : [...actual, foto]
    })
  const idPortada = elegidas.some((f) => f.id === portada) ? portada : (elegidas[0]?.id ?? null)

  const crear = async (subir) => {
    setCreando(true)
    setError(null)
    let album
    try {
      album = await FototecaService.crearAlbum(salida ? { publicacionId: salida.publicacionId } : { titulo: tituloLimpio })
    } catch (e) {
      setError(textoDeError(e, T.errorCrear))
      setCreando(false)
      return
    }
    let entraron = 0
    let movidaPortada = false
    for (const foto of elegidas) {
      try {
        await FototecaService.moverFoto(foto.id, album.id)
        entraron += 1
        if (foto.id === idPortada) movidaPortada = true
      } catch {
        // una foto que no entra no cancela el álbum: se informa al final
      }
    }
    if (movidaPortada) {
      try {
        await FototecaService.editarAlbum(album.id, { portadaFotoId: idPortada })
      } catch {
        // sin portada elegida el álbum usa la primera foto
      }
    }
    await onCreado?.(album, { entraron, total: elegidas.length }, { subir })
    onCerrar()
  }

  const mostrarPortada = paso === 3
  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <div className="perfil-nuevo-album">
        <p className="perfil-nuevo-album__paso">{T.paso(paso, PASOS)}</p>

        {paso === 1 && (
          <>
            <h3 className="perfil-nuevo-album__subtitulo">{T.salidaTitulo}</h3>
            <p className="perfil-nuevo-album__ayuda">{T.salidaAyuda}</p>
            {salida ? (
              <p className="perfil-nuevo-album__ayuda">
                <strong>{salida.titulo}</strong>{' '}
                <button type="button" className="ui-seccion-cabecera__accion" onClick={() => setSalida(null)}>
                  {fototecaTextos.editarAlbum.cambiarSalida}
                </button>
              </p>
            ) : (
              <ListaSalidas onElegir={(s) => { setSalida(s); setPaso(2) }} />
            )}
            {!salida && (
              <div className="perfil-nuevo-album__campo">
                <Campo
                  etiqueta={T.tituloLibre}
                  value={titulo}
                  maxLength={TITULO_MAXIMO}
                  placeholder={T.placeholderTitulo}
                  onChange={(e) => setTitulo(e.target.value)}
                />
              </div>
            )}
            <div className="perfil-nuevo-album__acciones">
              <Boton variante="fantasma" onClick={onCerrar}>
                {fototecaTextos.editarAlbum.cancelar}
              </Boton>
              <Boton variante="primario" disabled={!puedeSeguir} onClick={() => setPaso(2)}>
                {T.siguiente}
              </Boton>
            </div>
          </>
        )}

        {paso === 2 && (
          <>
            <h3 className="perfil-nuevo-album__subtitulo">{T.fotosTitulo}</h3>
            <p className="perfil-nuevo-album__ayuda">{T.fotosAyuda}</p>
            {fotos === null ? (
              <Esqueleto variante="tarjeta" lineas={2} etiqueta="Cargando tus fotos…" />
            ) : fotos.length === 0 ? (
              <p className="perfil-nuevo-album__ayuda">{T.sinFotosPropias}</p>
            ) : (
              <>
                <ul className="perfil-nuevo-album__grilla" aria-label={T.tusFotos}>
                  {fotos.map((f, i) => {
                    const activa = elegidas.some((x) => x.id === f.id)
                    return (
                      <li key={f.id}>
                        <button type="button" className="perfil-nuevo-album__celda" aria-pressed={activa} aria-label={T.elegirFoto(i + 1)} onClick={() => alternar(f)}>
                          <img src={FototecaService.urlFoto(f)} alt="" loading="lazy" />
                          {activa && (
                            <span className="perfil-nuevo-album__marca" aria-hidden="true">
                              <Icono nombre="check" />
                            </span>
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
                <p className="perfil-nuevo-album__contador" role="status">
                  {T.elegidas(elegidas.length, maximoPorAlbum)}
                </p>
              </>
            )}
            {error && <Alerta variante="error">{error}</Alerta>}
            <div className="perfil-nuevo-album__acciones">
              <Boton variante="fantasma" onClick={() => setPaso(1)} disabled={creando}>
                {T.atras}
              </Boton>
              <Boton variante="secundario" onClick={() => crear(true)} disabled={creando || fotos === null}>
                {fototecaTextos.album.agregarFotos}
              </Boton>
              <Boton variante="primario" onClick={() => (elegidas.length > 0 ? setPaso(3) : crear(false))} disabled={creando || fotos === null}>
                {elegidas.length > 0 ? T.siguiente : creando ? T.creando : T.crear}
              </Boton>
            </div>
          </>
        )}

        {mostrarPortada && (
          <>
            <h3 className="perfil-nuevo-album__subtitulo">{T.portadaTitulo}</h3>
            <p className="perfil-nuevo-album__ayuda">{T.portadaAyuda}</p>
            <ul className="perfil-nuevo-album__grilla" aria-label={T.portadaTitulo}>
              {elegidas.map((f, i) => (
                <li key={f.id}>
                  <button type="button" className="perfil-nuevo-album__celda" aria-pressed={f.id === idPortada} aria-label={T.portada(i + 1)} onClick={() => setPortada(f.id)}>
                    <img src={FototecaService.urlFoto(f)} alt="" loading="lazy" />
                    {f.id === idPortada && (
                      <span className="perfil-nuevo-album__marca" aria-hidden="true">
                        <Icono nombre="check" />
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {error && <Alerta variante="error">{error}</Alerta>}
            <div className="perfil-nuevo-album__acciones">
              <Boton variante="fantasma" onClick={() => setPaso(2)} disabled={creando}>
                {T.atras}
              </Boton>
              <Boton variante="primario" onClick={() => crear(false)} disabled={creando}>
                {creando ? T.creando : T.crear}
              </Boton>
            </div>
          </>
        )}
      </div>
    </HojaDialogo>
  )
}

export default NuevoAlbum
