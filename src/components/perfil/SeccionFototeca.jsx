import { useEffect, useRef, useState } from 'react'
import { useBorradores } from '../../hooks/useBorradores'
import { useFototeca } from '../../hooks/useFototeca'
import { BorradoresService } from '../../services/borradoresService'
import { FototecaService } from '../../services/fototecaService'
import { lugaresLibres } from '../../utils/albumesFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import EstadoVacio from '../ui/EstadoVacio'
import Icono from '../ui/Icono'
import SeccionCabecera from '../ui/SeccionCabecera'
import AlbumFototeca from './AlbumFototeca'
import HojaBorradores, { EntradaBorradores } from './BorradoresFototeca'
import EditorFoto from './EditorFoto'
import ElegirAlbum from './ElegirAlbum'
import HojaAlbum from './HojaAlbum'
import NuevoAlbum from './NuevoAlbum'
import OrganizarFototeca from './OrganizarFototeca'
import PistaFototeca from './PistaFototeca'
import SubirFotos from './SubirFotos'
import '../../css/paginas/perfil.css'
import '../../css/paginas/albumes.css'

const MAXIMO_TITULO = 30
const ID_TITULO = 'perfil-fototeca'
const T = fototecaTextos

/**
 * Sección "Fototeca" del perfil: un diario de salidas. Propia: el título se renombra en el lugar (lápiz como el del
 * @usuario: Enter o ✓ guarda, Escape o ✕ cancela; `onGuardar(texto)` devuelve el título efectivo y, si lanza, se
 * muestra el error); los álbumes van en una fila (mazos con portada, título o salida y fecha) con la ficha "Agregar
 * fotos" a la misma altura y separación, y la cabecera ofrece "Nuevo álbum", "Organizar" y "Borradores (N)". Ajena:
 * solo la fila de álbumes visibles, y solo si hay (la privacidad, incluida la de cada álbum vinculado a una salida, la
 * decide el servidor; si deja de haber acceso, la sección desaparece). `albumesIniciales` son los primeros que ya
 * trajo `/secciones`; con `hayMas` se completa la lista por la ruta autorizada. Tocar un mazo abre la hoja del álbum.
 * `albumInicial` (id) abre ya ese álbum (p. ej. desde "Fui") y `fotoInicial` (id de una foto, p. ej. desde una
 * notificación) abre el álbum que la contiene y su visor en esa foto, y con `comentarioInicial` (`{ resaltar }`) además los
 * comentarios de esa foto resaltando ese comentario; ambos avisan con `onFotoInicialAbierta()`.
 */
function SeccionFototeca({ titulo, onGuardar, propia = false, usuarioId, albumesIniciales, hayMas = false, duenio = null, fotoInicial = null, albumInicial = null, comentarioInicial = null, onFotoInicialAbierta }) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [volverFoco, setVolverFoco] = useState(false)
  const [albumAbierto, setAlbumAbierto] = useState(null) // resumen del álbum abierto
  const [aperturaAlbum, setAperturaAlbum] = useState({ modo: 'visor', accion: null }) // cómo se abrió
  const [subiendo, setSubiendo] = useState(false)
  const [creando, setCreando] = useState(false)
  const [organizando, setOrganizando] = useState(null) // { album } | {}
  const [albumNuevo, setAlbumNuevo] = useState(null) // álbum recién creado al que subir fotos
  const { avisar } = useToast()
  const confirmar = useConfirmar()
  // Borradores: solo del perfil propio (en uno ajeno ni se consultan).
  const borradores = useBorradores({ activo: propia && Boolean(usuarioId) })
  const [hojaBorradores, setHojaBorradores] = useState(false)
  const [borradorAbierto, setBorradorAbierto] = useState(null)
  const [porPublicar, setPorPublicar] = useState(null) // { archivo, leyenda } de un borrador esperando álbum
  const lapiz = useRef(null)

  const datos = useFototeca(usuarioId, {
    propia,
    activo: Boolean(usuarioId) && (propia || hayMas),
    iniciales: propia ? undefined : albumesIniciales,
  })
  const albumes = datos.estado === 'ok' ? datos.albumes : []
  const cantidadTotal = datos.cantidad ?? 0
  const libres = lugaresLibres({ cantidadAlbum: 0, cantidadTotal, maximoPorAlbum: datos.maximoPorAlbum, maximo: datos.maximo })

  // Abrir un álbum o una foto de entrada (una sola vez, cuando ya cargaron los álbumes).
  const entradaAtendida = useRef(false)
  const alAbrirEntrada = useRef(onFotoInicialAbierta)
  alAbrirEntrada.current = onFotoInicialAbierta
  const [fotoAlAbrir, setFotoAlAbrir] = useState(null)
  const [comentarioAlAbrir, setComentarioAlAbrir] = useState(null)
  useEffect(() => {
    if (entradaAtendida.current || datos.cargando) return
    if (!fotoInicial && !albumInicial) return
    if (albumes.length === 0 && datos.estado === 'ok' && !propia && hayMas) return
    entradaAtendida.current = true
    let cancelado = false
    const abrirAlbum = (album, foto) => {
      if (cancelado || !album) return alAbrirEntrada.current?.()
      setFotoAlAbrir(foto ?? null)
      setComentarioAlAbrir(foto ? comentarioInicial : null)
      setAlbumAbierto(album)
      return undefined
    }
    if (albumInicial) {
      abrirAlbum(albumes.find((a) => a.id === albumInicial))
    } else {
      const local = albumes.find((a) => a.primeras?.some((f) => f.id === fotoInicial) || a.portada?.id === fotoInicial)
      if (local) abrirAlbum(local, fotoInicial)
      else {
        FototecaService.albumDeFoto(usuarioId, fotoInicial)
          .then((r) => abrirAlbum(albumes.find((a) => a.id === r?.albumId), fotoInicial))
          .catch(() => alAbrirEntrada.current?.())
      }
    }
    return () => {
      cancelado = true
    }
  })

  const TB = T.borradores
  const abrirBorrador = (b) => {
    setHojaBorradores(false)
    setBorradorAbierto(b)
  }
  // "Guardar borrador" de uno reabierto: la imagen ya está en el servidor, solo cambian el estado y la miniatura.
  const guardarBorrador = async ({ imagen, miniatura, estado }) => {
    await BorradoresService.actualizar(borradorAbierto.id, { ...(imagen ? { imagen } : {}), miniatura, estado })
    avisar({ tipo: 'exito', texto: TB.guardado })
    await borradores.recargar()
    setBorradorAbierto(null)
  }
  // "Subir" desde un borrador: pide el álbum y recién ahí sube la foto final y borra el borrador.
  const publicarBorrador = async ({ archivo, leyenda }) => {
    setPorPublicar({ archivo, leyenda })
  }
  const subirBorradorA = async (album) => {
    const id = borradorAbierto.id
    const { archivo, leyenda } = porPublicar
    try {
      await FototecaService.subir(archivo, leyenda, { albumId: album.id })
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, T.errores.generico) })
      setPorPublicar(null)
      return
    }
    try {
      await BorradoresService.borrar(id)
    } catch {
      // la foto ya se subió; el borrador sobrante caduca solo
    }
    await datos.recargar()
    await borradores.recargar()
    avisar({ tipo: 'exito', texto: TB.publicada })
    setPorPublicar(null)
    setBorradorAbierto(null)
  }
  const eliminarBorrador = async (b) => {
    const acepto = await confirmar({ titulo: TB.confirmarTitulo, mensaje: TB.confirmarMensaje, textoConfirmar: TB.eliminar, destructivo: true })
    if (!acepto) return
    try {
      await BorradoresService.borrar(b.id)
      avisar({ tipo: 'exito', texto: TB.eliminado })
      if (borradores.borradores.length <= 1) setHojaBorradores(false)
      await borradores.recargar()
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, TB.errorEliminar) })
    }
  }

  useEffect(() => {
    if (!editando && volverFoco) {
      lapiz.current?.focus()
      setVolverFoco(false)
    }
  }, [editando, volverFoco])

  // Sugerencia de renombrado: solo en el perfil propio y mientras conserva el nombre por defecto.
  const nombrePorDefecto = !titulo || titulo === 'Fototeca'
  const elegirNombre = async (nombre) => {
    try {
      await onGuardar(nombre)
      avisar({ tipo: 'exito', texto: T.pista.exito(nombre) })
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos guardar el nombre. Probá de nuevo.') })
    }
  }
  const abrir = () => {
    setValor(titulo)
    setError('')
    setEditando(true)
  }
  const cerrar = () => {
    setEditando(false)
    setVolverFoco(true)
  }
  const guardar = async (evento) => {
    evento?.preventDefault()
    const nuevo = valor.trim()
    if (nuevo === titulo) {
      cerrar()
      return
    }
    setGuardando(true)
    try {
      await onGuardar(nuevo)
      setError('')
      cerrar()
    } catch (e) {
      setError(textoDeError(e, 'No pudimos guardar el nombre. Probá de nuevo.'))
    } finally {
      setGuardando(false)
    }
  }
  const alTeclear = (evento) => {
    if (evento.key === 'Escape') {
      evento.preventDefault()
      cerrar()
    }
  }

  if (!propia && albumes.length === 0) return null

  const puedeCrear = albumes.length < (datos.maximoAlbumes ?? 50)
  const cabecera = propia ? (
    editando ? (
      <form className="perfil-fototeca__edicion" onSubmit={guardar} onKeyDown={alTeclear}>
        <Campo
          etiqueta="Nombre de la sección"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          maxLength={MAXIMO_TITULO}
          error={error}
          disabled={guardando}
          autoFocus
        />
        <BotonCircular etiqueta="Guardar nombre" icono="check" tamanio="sm" type="submit" disabled={guardando} />
        <BotonCircular etiqueta="Cancelar" icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={cerrar} disabled={guardando} />
      </form>
    ) : (
      <div className="ui-seccion-cabecera">
        <div className="ui-seccion-cabecera__textos perfil-fototeca__titulo">
          <h2 id={ID_TITULO}>{titulo}</h2>
          <BotonCircular ref={lapiz} etiqueta="Cambiar el nombre de la sección" icono="editar" tamanio="sm" className="ui-circular--plano" onClick={abrir} />
        </div>
        <div className="ui-seccion-cabecera__acciones perfil-fototeca__acciones">
          {puedeCrear && (
            <button type="button" className="ui-seccion-cabecera__accion" onClick={() => setCreando(true)}>
              {T.nuevoAlbum.boton}
            </button>
          )}
          {albumes.length > 0 && (
            <button type="button" className="ui-seccion-cabecera__accion" onClick={() => setOrganizando({})}>
              {T.organizar}
            </button>
          )}
          <EntradaBorradores cantidad={borradores.borradores.length} onClick={() => setHojaBorradores(true)} />
        </div>
      </div>
    )
  ) : (
    <SeccionCabecera id={ID_TITULO} titulo={titulo} />
  )

  let cuerpo
  if (datos.cargando) {
    cuerpo = <Esqueleto variante="tarjeta" lineas={1} etiqueta="Cargando álbumes…" />
  } else if (datos.error) {
    cuerpo = <Alerta variante="error">{textoDeError(datos.error, T.errorCarga)}</Alerta>
  } else if (albumes.length === 0) {
    cuerpo = (
      <EstadoVacio icono="imagen" texto={T.vacioPropio.texto} accion={{ texto: T.vacioPropio.accion, onClick: () => setSubiendo(true), variante: 'secundario' }} />
    )
  } else {
    cuerpo = (
      <ul className="ui-carrusel perfil-fototeca__fila" aria-label="Álbumes de fotos">
        {propia && libres > 0 && (
          <li className="perfil-fototeca__item">
            <button type="button" className="perfil-fototeca__agregar" onClick={() => setSubiendo(true)}>
              <Icono nombre="mas" />
              <span>{T.agregar}</span>
            </button>
          </li>
        )}
        {albumes.map((album) => (
          <li key={album.id} className="perfil-fototeca__item perfil-fototeca__item--album">
            <AlbumFototeca
              album={album}
              propia={propia}
              onAbrir={(a) => { setAperturaAlbum({ modo: 'visor', accion: null }); setAlbumAbierto(a) }}
              onAccion={(a, accion) => {
                if (accion === 'organizar') { setOrganizando({ album: a.id }); return }
                setAperturaAlbum(accion === 'ver' ? { modo: 'hoja', accion: null } : { modo: 'hoja', accion })
                setAlbumAbierto(a)
              }}
            />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <section className="perfil-seccion perfil-fototeca" aria-labelledby={editando ? undefined : ID_TITULO}>
      {cabecera}
      {propia && !editando && nombrePorDefecto && <PistaFototeca usuarioId={usuarioId} onElegir={elegirNombre} onEditar={abrir} />}
      {cuerpo}
      {albumAbierto && (
        <HojaAlbum
          key={albumAbierto.id}
          usuarioId={usuarioId}
          album={albumAbierto}
          propia={propia}
          duenio={duenio}
          albumes={albumes}
          cantidadTotal={cantidadTotal}
          maximo={datos.maximo}
          maximoPorAlbum={datos.maximoPorAlbum}
          fotoInicial={fotoAlAbrir}
          comentarioInicial={comentarioAlAbrir}
          modo={fotoAlAbrir ? 'visor' : aperturaAlbum.modo}
          accion={aperturaAlbum.accion}
          onFotoInicialAbierta={() => {
            setFotoAlAbrir(null)
            alAbrirEntrada.current?.()
          }}
          onOrganizar={(id) => {
            setAlbumAbierto(null)
            setOrganizando({ album: id })
          }}
          onCambio={datos.recargar}
          onCerrar={() => {
            setAlbumAbierto(null)
            if (fotoAlAbrir) alAbrirEntrada.current?.()
            setFotoAlAbrir(null)
            setComentarioAlAbrir(null)
          }}
        />
      )}
      {hojaBorradores && <HojaBorradores borradores={borradores.borradores} onAbrir={abrirBorrador} onEliminar={eliminarBorrador} onCerrar={() => setHojaBorradores(false)} />}
      {borradorAbierto && (
        <EditorFoto
          key={borradorAbierto.id}
          fuente={BorradoresService.urlImagen(borradorAbierto)}
          nombre={`borrador-${borradorAbierto.id}`}
          borrador={borradorAbierto}
          titulo={T.editor.titulo}
          accion={T.editor.subir}
          onGuardarBorrador={guardarBorrador}
          onConfirmar={publicarBorrador}
          onCerrar={() => setBorradorAbierto(null)}
        />
      )}
      {porPublicar && <ElegirAlbum albumes={albumes} maximoPorAlbum={datos.maximoPorAlbum} onElegido={subirBorradorA} onCerrar={() => setPorPublicar(null)} />}
      {subiendo && (
        <SubirFotos
          albumes={albumes}
          cantidadTotal={cantidadTotal}
          maximo={datos.maximo}
          maximoPorAlbum={datos.maximoPorAlbum}
          onSubidas={datos.recargar}
          onBorradorGuardado={borradores.recargar}
          onCerrar={() => setSubiendo(false)}
        />
      )}
      {albumNuevo && (
        <SubirFotos
          album={albumNuevo}
          albumes={albumes}
          cantidadTotal={cantidadTotal}
          maximo={datos.maximo}
          maximoPorAlbum={datos.maximoPorAlbum}
          onSubidas={datos.recargar}
          onBorradorGuardado={borradores.recargar}
          onCerrar={() => setAlbumNuevo(null)}
        />
      )}
      {creando && (
        <NuevoAlbum
          albumes={albumes}
          maximoPorAlbum={datos.maximoPorAlbum}
          onCreado={async (album, resumen, { subir } = {}) => {
            await datos.recargar()
            if (resumen.total > 0) {
              avisar({ tipo: resumen.entraron === resumen.total ? 'exito' : 'info', texto: resumen.entraron === resumen.total ? T.nuevoAlbum.creado : T.nuevoAlbum.ingresaron(resumen.entraron, resumen.total) })
            } else {
              avisar({ tipo: 'exito', texto: T.nuevoAlbum.creado })
            }
            if (subir) setAlbumNuevo({ ...album, cantidad: resumen.entraron })
          }}
          onCerrar={() => setCreando(false)}
        />
      )}
      {organizando && (
        <OrganizarFototeca albumes={albumes} maximoPorAlbum={datos.maximoPorAlbum} albumInicial={organizando.album ?? null} onCambio={datos.recargar} onCerrar={() => setOrganizando(null)} />
      )}
    </section>
  )
}

export default SeccionFototeca
