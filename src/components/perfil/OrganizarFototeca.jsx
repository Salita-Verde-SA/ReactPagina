import { useEffect, useRef, useState } from 'react'
import { useReordenable } from '../../hooks/useReordenable'
import { FototecaService } from '../../services/fototecaService'
import { tituloAlbum } from '../../utils/albumesFototeca'
import { moverIndice } from '../../utils/reordenar'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import AsaArrastre from '../ui/AsaArrastre'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import HojaMoverFoto from './HojaMoverFoto'
import '../../css/paginas/perfil.css'
import '../../css/paginas/albumes.css'

const T = fototecaTextos.organizarHoja
const LEYENDA_MAXIMA = 140

const mismoOrden = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])

/**
 * Fotos de un álbum dentro de "Organizar Fototeca": una fila por foto con miniatura, leyenda editable, asa "⋮⋮" para
 * reordenar (arrastrando o con el teclado), "Usar como portada", "Mover a otro álbum" y eliminar con confirmación.
 * Leyenda, portada, mover y eliminar actúan al instante; el orden lo guarda el botón de la hoja (`onOrden(albumId,
 * ids)` informa el orden actual, o `null` si volvió al original). Cada movimiento se anuncia en una región `aria-live`.
 */
function FotosDeAlbum({ album, albumes, maximoPorAlbum, onOrden, onCambio, deshabilitado }) {
  const { avisar } = useToast()
  const confirmar = useConfirmar()
  const [detalle, setDetalle] = useState(null)
  const [lista, setLista] = useState([])
  const [portadaId, setPortadaId] = useState(album.portada?.id ?? null)
  const [moviendo, setMoviendo] = useState(null)
  const [error, setError] = useState(null)
  const original = useRef([])
  const guardadas = useRef({})
  const reordenar = useReordenable({ cantidad: lista.length, alMover: (desde, hasta) => setLista((l) => moverIndice(l, desde, hasta)) })

  useEffect(() => {
    let vigente = true
    FototecaService.albumPropio(album.id)
      .then((d) => {
        if (!vigente) return
        original.current = (d.fotos ?? []).map((f) => f.id)
        guardadas.current = Object.fromEntries((d.fotos ?? []).map((f) => [f.id, f.leyenda ?? '']))
        setDetalle(d)
        setLista((d.fotos ?? []).map((f) => ({ ...f })))
        setPortadaId(d.portada?.id ?? d.fotos?.[0]?.id ?? null)
      })
      .catch((e) => vigente && setError(textoDeError(e, T.errorGuardar)))
    return () => {
      vigente = false
    }
  }, [album.id])

  useEffect(() => {
    if (!detalle) return
    const ids = lista.map((f) => f.id)
    onOrden(album.id, mismoOrden(ids, original.current.filter((id) => ids.includes(id))) ? null : ids)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista])

  const guardarLeyenda = async (foto) => {
    const nueva = (foto.leyenda ?? '').trim()
    if (nueva === (guardadas.current[foto.id] ?? '')) return
    try {
      await FototecaService.cambiarLeyenda(foto.id, nueva || null)
      guardadas.current[foto.id] = nueva
      setError(null)
      onCambio?.()
    } catch (e) {
      setError(textoDeError(e, T.errorLeyenda))
    }
  }

  const eliminar = async (foto, numero) => {
    const acepto = await confirmar({ titulo: T.confirmarTitulo, mensaje: T.confirmarMensaje, textoConfirmar: T.confirmarAccion, destructivo: true })
    if (!acepto) return
    try {
      await FototecaService.borrar(foto.id)
      setLista((l) => l.filter((f) => f.id !== foto.id))
      original.current = original.current.filter((id) => id !== foto.id)
      setError(null)
      reordenar.anunciar(`${T.eliminada} (${numero})`)
      avisar({ tipo: 'exito', texto: T.eliminada })
      onCambio?.()
    } catch (e) {
      setError(textoDeError(e, T.errorEliminar))
    }
  }

  const usarPortada = async (foto) => {
    try {
      await FototecaService.editarAlbum(album.id, { portadaFotoId: foto.id })
      setPortadaId(foto.id)
      avisar({ tipo: 'exito', texto: T.portadaCambiada })
      onCambio?.()
    } catch (e) {
      setError(textoDeError(e, T.errorPortada))
    }
  }

  if (!detalle) {
    return error ? <Alerta variante="error">{error}</Alerta> : <Esqueleto variante="tarjeta" lineas={2} etiqueta="Cargando las fotos…" />
  }

  return (
    <div className="perfil-organizar-albumes__fotos">
      <ul className="perfil-organizar__lista" aria-label={T.fotosDe(tituloAlbum(album))}>
        {lista.map((foto, i) => (
          <li key={foto.id} ref={reordenar.refFila(i)} className="perfil-organizar-fotos__fila" {...reordenar.estadoFila(i)}>
            <span className="perfil-organizar-fotos__miniatura" aria-hidden="true">
              <img src={FototecaService.urlFoto(foto)} alt="" loading="lazy" />
            </span>
            <Campo
              etiqueta={T.leyenda(i + 1)}
              value={foto.leyenda ?? ''}
              maxLength={LEYENDA_MAXIMA}
              onChange={(e) => setLista((l) => l.map((f) => (f.id === foto.id ? { ...f, leyenda: e.target.value } : f)))}
              onBlur={() => guardarLeyenda(foto)}
              disabled={deshabilitado}
            />
            <div className="perfil-organizar-fotos__acciones">
              <AsaArrastre etiqueta={T.reordenar(i + 1)} disabled={deshabilitado} {...reordenar.propsAsa(i)} />
              {foto.id === portadaId ? (
                <span className="perfil-organizar-fotos__portada">{T.esPortada}</span>
              ) : (
                <BotonCircular etiqueta={T.portada(i + 1)} icono="imagen" tamanio="sm" className="ui-circular--plano" disabled={deshabilitado} onClick={() => usarPortada(foto)} />
              )}
              <BotonCircular etiqueta={T.mover(i + 1)} icono="mas-opciones" tamanio="sm" className="ui-circular--plano" disabled={deshabilitado} onClick={() => setMoviendo(foto)} />
              <BotonCircular etiqueta={T.eliminar(i + 1)} icono="papelera" tamanio="sm" className="ui-circular--plano" disabled={deshabilitado} onClick={() => eliminar(foto, i + 1)} />
            </div>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="solo-lectores">
        {reordenar.anuncio}
      </p>
      {error && <Alerta variante="error">{error}</Alerta>}
      {moviendo && (
        <HojaMoverFoto
          foto={moviendo}
          albumes={albumes}
          albumActualId={album.id}
          maximoPorAlbum={maximoPorAlbum}
          onMovida={() => {
            setLista((l) => l.filter((f) => f.id !== moviendo.id))
            original.current = original.current.filter((id) => id !== moviendo.id)
            return onCambio?.()
          }}
          onCerrar={() => setMoviendo(null)}
        />
      )}
    </div>
  )
}

/**
 * Hoja "Organizar Fototeca": los álbumes propios en una lista que se reordena con la manija "⋮⋮" (arrastrando o con
 * el teclado; el orden es el que verán las demás personas) y, dentro de cada álbum, sus fotos (`FotosDeAlbum`).
 * "Guardar orden" (único botón primario) envía `PUT /albumes/orden` y `PUT /albumes/{id}/orden` solo para lo que
 * cambió. `albumInicial` abre ya las fotos de ese álbum. `onCambio()` refresca la Fototeca del perfil.
 */
function OrganizarFototeca({ albumes, maximoPorAlbum = 30, albumInicial = null, onCerrar, onCambio }) {
  const { avisar } = useToast()
  const [lista, setLista] = useState(() => albumes.map((a) => ({ ...a })))
  const [abierto, setAbierto] = useState(albumInicial)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const ordenFotos = useRef({})
  const original = useRef(albumes.map((a) => a.id))
  const reordenar = useReordenable({ cantidad: lista.length, alMover: (desde, hasta) => setLista((l) => moverIndice(l, desde, hasta)) })

  const guardar = async () => {
    setGuardando(true)
    setError(null)
    try {
      const ids = lista.map((a) => a.id)
      if (!mismoOrden(ids, original.current)) await FototecaService.ordenarAlbumes(ids)
      for (const [albumId, orden] of Object.entries(ordenFotos.current)) {
        if (orden && ids.includes(albumId)) await FototecaService.ordenarFotos(albumId, orden)
      }
      avisar({ tipo: 'exito', texto: T.guardado })
      await onCambio?.()
      onCerrar()
    } catch (e) {
      setError(textoDeError(e, T.errorGuardar))
      setGuardando(false)
    }
  }

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <div className="perfil-organizar-fotos">
        <p className="perfil-organizar__ayuda">{T.ayuda}</p>
        {lista.length === 0 ? (
          <p className="perfil-organizar__ayuda">{T.sinAlbumes}</p>
        ) : (
          <ul className="perfil-organizar-albumes" aria-label={T.albumes}>
            {lista.map((album, i) => {
              const nombre = tituloAlbum(album)
              const expandido = abierto === album.id
              return (
                <li key={album.id} ref={reordenar.refFila(i)} className="perfil-organizar-albumes__fila" {...reordenar.estadoFila(i)}>
                  <div className="perfil-organizar-albumes__cabecera">
                    <span className="perfil-organizar-albumes__miniatura" aria-hidden="true">
                      {album.portada ? <img src={FototecaService.urlFoto(album.portada)} alt="" loading="lazy" /> : <Icono nombre="imagen" />}
                    </span>
                    <span className="perfil-organizar-albumes__textos">
                      <span className="perfil-organizar-albumes__nombre">{nombre}</span>
                      <span className="perfil-organizar-albumes__cantidad">{fototecaTextos.album.fotos(album.cantidad ?? 0)}</span>
                    </span>
                    <div className="perfil-organizar-albumes__acciones">
                      <AsaArrastre etiqueta={T.reordenarAlbum(nombre)} disabled={guardando} {...reordenar.propsAsa(i)} />
                      {(album.cantidad ?? 0) > 0 && (
                        <BotonCircular
                          etiqueta={expandido ? T.cerrarFotos(nombre) : T.verFotos(nombre, album.cantidad)}
                          icono={expandido ? 'arriba' : 'abajo'}
                          tamanio="sm"
                          className="ui-circular--plano"
                          aria-expanded={expandido}
                          onClick={() => setAbierto(expandido ? null : album.id)}
                        />
                      )}
                    </div>
                  </div>
                  {expandido && (
                    <FotosDeAlbum
                      album={album}
                      albumes={lista}
                      maximoPorAlbum={maximoPorAlbum}
                      deshabilitado={guardando}
                      onCambio={onCambio}
                      onOrden={(id, orden) => {
                        ordenFotos.current[id] = orden
                      }}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
        <p role="status" aria-live="polite" className="solo-lectores">
          {reordenar.anuncio}
        </p>
        {error && <Alerta variante="error">{error}</Alerta>}
        <div className="perfil-organizar__acciones">
          <Boton variante="primario" onClick={guardar} disabled={guardando || lista.length === 0}>
            {guardando ? T.guardando : T.guardar}
          </Boton>
        </div>
      </div>
    </HojaDialogo>
  )
}

export default OrganizarFototeca
