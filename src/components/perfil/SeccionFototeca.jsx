import { useEffect, useRef, useState } from 'react'
import { useBorradores } from '../../hooks/useBorradores'
import { useFototeca } from '../../hooks/useFototeca'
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
import { BorradoresService } from '../../services/borradoresService'
import { FototecaService } from '../../services/fototecaService'
import { agruparEnAlbumes } from '../../utils/albumesFototeca'
import AlbumFototeca from './AlbumFototeca'
import HojaBorradores, { EntradaBorradores } from './BorradoresFototeca'
import EditorFoto from './EditorFoto'
import OrganizarFototeca from './OrganizarFototeca'
import PistaFototeca from './PistaFototeca'
import SubirFotos from './SubirFotos'
import VisorFotos from './VisorFotos'
import '../../css/paginas/perfil.css'

const MAXIMO = 30
const ID_TITULO = 'perfil-fototeca'
const T = fototecaTextos

/**
 * Sección "Fototeca" del perfil. Propia: el título se renombra en el lugar (lápiz como el del @usuario: Enter o ✓
 * guarda, Escape o ✕ cancela; `onGuardar(texto)` devuelve el título efectivo y, si lanza, se muestra el error),
 * las fotos van en una fila con "Agregar fotos" y "Organizar". Ajena: solo la fila de fotos, y solo si hay (la
 * privacidad la decide el servidor; si deja de haber acceso, la sección desaparece). `fotosIniciales` son las
 * primeras que ya trajo `/secciones`; con `hayMas` se completa la lista (hasta 30) por la ruta autorizada.
 * Tocar una miniatura abre el visor. Con `fotoInicial` (id de una foto, p. ej. desde una notificación) abre el visor en
 * esa foto en cuanto cargan las fotos y avisa con `onFotoInicialAbierta()` una sola vez (exista o no la foto).
 */
function SeccionFototeca({ titulo, onGuardar, propia = false, usuarioId, fotosIniciales, titulosAlbumes, hayMas = false, duenio = null, fotoInicial = null, onFotoInicialAbierta }) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [volverFoco, setVolverFoco] = useState(false)
  const [visor, setVisor] = useState(null) // { album, foto }
  const [subiendo, setSubiendo] = useState(false)
  const [organizando, setOrganizando] = useState(false)
  const [edicion, setEdicion] = useState(null) // { foto, visor }: la foto que se edita y el visor al que se vuelve
  const { avisar } = useToast()
  const confirmar = useConfirmar()
  // Borradores: solo del perfil propio (en uno ajeno ni se consultan).
  const borradores = useBorradores({ activo: propia && Boolean(usuarioId) })
  const [hojaBorradores, setHojaBorradores] = useState(false)
  const [borradorAbierto, setBorradorAbierto] = useState(null)
  const lapiz = useRef(null)

  const datos = useFototeca(usuarioId, {
    propia,
    activo: Boolean(usuarioId) && (propia || hayMas),
    iniciales: propia ? undefined : fotosIniciales,
  })
  const fotos = datos.estado === 'ok' ? datos.fotos : []
  const albumes = agruparEnAlbumes(fotos, propia ? datos.titulosAlbumes : titulosAlbumes)
  const fotoInicialAtendida = useRef(false)
  const alAbrirFotoInicial = useRef(onFotoInicialAbierta)
  alAbrirFotoInicial.current = onFotoInicialAbierta
  useEffect(() => {
    if (!fotoInicial || fotoInicialAtendida.current || datos.cargando) return
    if (fotos.length === 0 && datos.estado === 'ok' && !propia && hayMas) return
    fotoInicialAtendida.current = true
    for (let a = 0; a < albumes.length; a++) {
      const f = albumes[a].fotos.findIndex((x) => x.id === fotoInicial)
      if (f >= 0) {
        setVisor({ album: a, foto: f })
        break
      }
    }
    alAbrirFotoInicial.current?.()
  })
  const titularAlbum = async (indice, texto) => {
    await FototecaService.titularAlbum(indice, texto)
    await datos.recargar()
  }
  const cambiarLeyenda = async (fotoId, texto) => {
    await FototecaService.cambiarLeyenda(fotoId, texto)
    await datos.recargar()
  }
  const TM = T.menuFoto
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
  // "Subir" desde un borrador: sube la foto final por el flujo normal y recién ahí borra el borrador.
  const publicarBorrador = async ({ archivo, leyenda }) => {
    const id = borradorAbierto.id
    await FototecaService.subir(archivo, leyenda)
    try {
      await BorradoresService.borrar(id)
    } catch {
      // la foto ya se subió; el borrador sobrante caduca solo
    }
    await datos.recargar()
    await borradores.recargar()
    avisar({ tipo: 'exito', texto: TB.publicada })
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
  // "Editar foto": el visor se retira mientras dura el editor y se retoma en la misma foto al guardar o cancelar.
  const editarFoto = (f) => {
    setEdicion({ foto: f, visor })
    setVisor(null)
  }
  const cerrarEditor = () => {
    setVisor(edicion?.visor ?? null)
    setEdicion(null)
  }
  const guardarEdicion = async ({ archivo, leyenda }) => {
    const f = edicion.foto
    await FototecaService.reemplazarImagen(f.id, archivo)
    if (leyenda !== (f.leyenda ?? '')) await FototecaService.cambiarLeyenda(f.id, leyenda)
    await datos.recargar()
    avisar({ tipo: 'exito', texto: TM.actualizada })
    cerrarEditor()
  }
  const eliminarFoto = async (f) => {
    const acepto = await confirmar({
      titulo: TM.confirmarTitulo,
      mensaje: TM.confirmarMensaje,
      textoConfirmar: TM.eliminar,
      destructivo: true,
    })
    if (!acepto) return
    try {
      await FototecaService.borrar(f.id)
      const quedan = fotosDelVisor.filter((x) => x.id !== f.id)
      setVisor(quedan.length === 0 ? null : { ...visor, foto: Math.min(visor.foto, quedan.length - 1) })
      avisar({ tipo: 'exito', texto: TM.eliminada })
      await datos.recargar()
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, TM.errorEliminar) })
    }
  }
  const fotosDelVisor = visor ? (albumes[visor.album]?.fotos ?? []) : []
  const libres = Math.max(0, (datos.maximo ?? MAXIMO) - (propia ? datos.cantidad : fotos.length))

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

  if (!propia && fotos.length === 0) return null

  const cabecera = propia ? (
    editando ? (
      <form className="perfil-fototeca__edicion" onSubmit={guardar} onKeyDown={alTeclear}>
        <Campo
          etiqueta="Nombre de la sección"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          maxLength={MAXIMO}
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
          <BotonCircular
            ref={lapiz}
            etiqueta="Cambiar el nombre de la sección"
            icono="editar"
            tamanio="sm"
            className="ui-circular--plano"
            onClick={abrir}
          />
        </div>
        {fotos.length > 0 && (
          <div className="ui-seccion-cabecera__acciones">
            <button type="button" className="ui-seccion-cabecera__accion" onClick={() => setOrganizando(true)}>
              {T.organizar}
            </button>
          </div>
        )}
      </div>
    )
  ) : (
    <SeccionCabecera id={ID_TITULO} titulo={titulo} />
  )

  let cuerpo
  if (datos.cargando) {
    cuerpo = <Esqueleto variante="tarjeta" lineas={1} etiqueta="Cargando fotos…" />
  } else if (datos.error) {
    cuerpo = <Alerta variante="error">{textoDeError(datos.error, T.errorCarga)}</Alerta>
  } else if (fotos.length === 0) {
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
          <li key={album.indice} className="perfil-fototeca__item perfil-fototeca__item--album">
            <AlbumFototeca
              album={album}
              propia={propia}
              onAbrir={(i) => setVisor({ album: i, foto: 0 })}
              onTitular={titularAlbum}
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
      {propia && borradores.borradores.length > 0 && (
        <div className="perfil-borradores__fila">
          <EntradaBorradores cantidad={borradores.borradores.length} onClick={() => setHojaBorradores(true)} />
        </div>
      )}
      {cuerpo}
      {visor !== null && fotosDelVisor[visor.foto] && (
        <VisorFotos
          fotos={fotosDelVisor}
          indice={visor.foto}
          onCambiar={(foto) => setVisor({ ...visor, foto })}
          onCerrar={() => setVisor(null)}
          titulo={albumes[visor.album]?.titulo || titulo || null}
          autor={duenio ? { ...duenio, propio: propia } : null}
          duenioId={usuarioId}
          propia={propia}
          onLeyenda={cambiarLeyenda}
          onEditarFoto={editarFoto}
          onEliminar={eliminarFoto}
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
      {edicion && (
        <EditorFoto
          key={edicion.foto.id}
          fuente={FototecaService.urlFoto(edicion.foto)}
          nombre={`foto-${edicion.foto.id}`}
          leyendaInicial={edicion.foto.leyenda ?? ''}
          titulo={T.editor.titulo}
          accion={T.editor.guardar}
          onConfirmar={guardarEdicion}
          onCerrar={cerrarEditor}
        />
      )}
      {subiendo && <SubirFotos lugares={libres} onSubidas={datos.recargar} onBorradorGuardado={borradores.recargar} onCerrar={() => setSubiendo(false)} />}
      {organizando && <OrganizarFototeca fotos={fotos} onCambio={datos.recargar} onCerrar={() => setOrganizando(false)} />}
    </section>
  )
}

export default SeccionFototeca
