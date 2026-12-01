import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAlbum } from '../../hooks/useAlbum'
import { FototecaService } from '../../services/fototecaService'
import { ESTADOS_AVISO, fechaCorta, lugaresLibres, tituloAlbum } from '../../utils/albumesFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Esqueleto from '../ui/Esqueleto'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import EditarAlbum from './EditarAlbum'
import EditorFoto from './EditorFoto'
import EliminarAlbum from './EliminarAlbum'
import HojaMoverFoto from './HojaMoverFoto'
import SubirFotos from './SubirFotos'
import VisorFotos from './VisorFotos'
import '../../css/paginas/albumes.css'

const T = fototecaTextos.album
const TM = fototecaTextos.menuFoto
const TE = fototecaTextos.editor

/**
 * Hoja de un álbum (pantalla completa en móvil): título, salida enlazada a `/evento/:id` y lugar a `/lugar/:id`
 * (solo si `salida` no es null), fecha, aviso a la dueña cuando nadie más lo ve, la grilla 4:5 de sus fotos y, al tocar
 * una, el visor coverflow. La dueña (`propia`) además agrega fotos, edita, organiza y elimina el álbum, y desde el
 * visor edita, mueve o elimina cada foto. `comentarioInicial` (`{ resaltar }`, de una notificación de comentario)
 * abre además los comentarios de la foto inicial y resalta ese comentario. `onCambio()` refresca la Fototeca del perfil; con `fotoInicial` (id) abre
 * el visor en esa foto cuando carga y avisa con `onFotoInicialAbierta()`. Si el álbum deja de estar disponible
 * (404) lo dice y se puede cerrar.
 */
function HojaAlbum({
  usuarioId,
  album,
  propia = false,
  duenio = null,
  albumes = [],
  cantidadTotal = 0,
  maximo = 200,
  maximoPorAlbum = 30,
  fotoInicial = null,
  comentarioInicial = null,
  onFotoInicialAbierta,
  /** 'visor': abre directo las fotos (sin la hoja); 'hoja': la grilla con acciones. */
  modo = 'hoja',
  /** Acción suelta desde el "•••" del álbum ('subir' | 'editar' | 'eliminar'): se muestra solo esa hoja. */
  accion = null,
  onOrganizar,
  onCambio,
  onCerrar,
}) {
  const datos = useAlbum(usuarioId, album.id, { propio: propia })
  const { avisar } = useToast()
  const confirmar = useConfirmar()
  const [visor, setVisor] = useState(null) // índice de la foto abierta
  const [subiendo, setSubiendo] = useState(accion === 'subir')
  const [editandoAlbum, setEditandoAlbum] = useState(accion === 'editar')
  const [eliminandoAlbum, setEliminandoAlbum] = useState(accion === 'eliminar')
  const directo = modo === 'visor' || Boolean(accion)
  const abrioVisor = useRef(false)
  const [edicion, setEdicion] = useState(null) // { foto, visor }
  const [moviendo, setMoviendo] = useState(null)
  const atendida = useRef(false)
  const alAbrirInicial = useRef(onFotoInicialAbierta)
  alAbrirInicial.current = onFotoInicialAbierta

  const detalle = datos.album
  const fotos = detalle?.fotos ?? []
  const resumen = detalle ?? album

  // Se evalúa en cada render a propósito: abre la foto una sola vez cuando ya cargó el álbum (`atendida`).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!fotoInicial || atendida.current || datos.cargando) return
    atendida.current = true
    const i = fotos.findIndex((f) => f.id === fotoInicial)
    if (i >= 0) setVisor(i)
    alAbrirInicial.current?.()
  })

  // Modo visor: cuando carga, abre la primera foto (o la pedida); sin fotos cae a la hoja para poder agregar.
  useEffect(() => {
    if (modo !== 'visor' || abrioVisor.current || datos.cargando || fotoInicial) return
    abrioVisor.current = true
    if (fotos.length > 0) setVisor(0)
  }, [modo, datos.cargando, fotos.length, fotoInicial])
  const mostrarHoja = !directo || (modo === 'visor' && !datos.cargando && fotos.length === 0)

  const refrescar = async () => {
    await datos.recargar()
    await onCambio?.()
  }

  const cambiarLeyenda = async (fotoId, texto) => {
    await FototecaService.cambiarLeyenda(fotoId, texto)
    await datos.recargar()
  }
  const eliminarFoto = async (f) => {
    const acepto = await confirmar({ titulo: TM.confirmarTitulo, mensaje: TM.confirmarMensaje, textoConfirmar: TM.eliminar, destructivo: true })
    if (!acepto) return
    try {
      await FototecaService.borrar(f.id)
      const quedan = fotos.filter((x) => x.id !== f.id)
      setVisor(quedan.length === 0 ? null : Math.min(visor ?? 0, quedan.length - 1))
      avisar({ tipo: 'exito', texto: TM.eliminada })
      await refrescar()
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, TM.errorEliminar) })
    }
  }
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
    await refrescar()
    avisar({ tipo: 'exito', texto: TM.actualizada })
    cerrarEditor()
  }

  const titulo = tituloAlbum(resumen)
  const aviso = propia ? T.avisos[ESTADOS_AVISO[resumen.estado]] : null
  const salida = resumen.salida
  const libres = lugaresLibres({ cantidadAlbum: fotos.length, cantidadTotal, maximoPorAlbum, maximo })

  let cuerpo
  if (datos.cargando) cuerpo = <Esqueleto variante="tarjeta" lineas={3} etiqueta={T.cargando} />
  else if (datos.estado === 'noEncontrado' || datos.estado === 'prohibido') cuerpo = <Alerta variante="info">{T.noDisponible}</Alerta>
  else if (datos.error) cuerpo = <Alerta variante="error">{textoDeError(datos.error, T.errorCarga)}</Alerta>
  else if (fotos.length === 0) cuerpo = <p className="perfil-nuevo-album__ayuda">{T.vacio}</p>
  else {
    cuerpo = (
      <ul className="perfil-hoja-album__grilla">
        {fotos.map((f, i) => (
          <li key={f.id}>
            <button type="button" className="perfil-hoja-album__foto" aria-label={T.abrirFoto(i + 1, fotos.length)} onClick={() => setVisor(i)}>
              <img src={FototecaService.urlFoto(f)} alt={f.leyenda || ''} loading="lazy" />
              {detalle?.portada?.id === f.id && fotos.length > 1 && <span className="perfil-hoja-album__portada">{fototecaTextos.organizarHoja.esPortada}</span>}
            </button>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
    {mostrarHoja && (
    <HojaDialogo titulo={titulo} onCerrar={onCerrar}>
      <div className="perfil-hoja-album">
        <div className="perfil-hoja-album__cabecera">
          <p className="perfil-hoja-album__meta">
            {salida && (
              <Link to={`/evento/${salida.publicacionId}`} aria-label={T.verEvento(salida.titulo)}>
                {salida.titulo}
              </Link>
            )}
            {salida?.lugarId && salida.lugarNombre && (
              <Link to={`/lugar/${salida.lugarId}`} aria-label={T.verLugar(salida.lugarNombre)}>
                {salida.lugarNombre}
              </Link>
            )}
            {resumen.fecha && <span>{fechaCorta(resumen.fecha)}</span>}
            <span>{T.fotos(fotos.length || resumen.cantidad || 0)}</span>
          </p>
        </div>
        {aviso && (
          <p className="perfil-hoja-album__aviso" role="note">
            <Icono nombre="candado" />
            <span>{aviso}</span>
          </p>
        )}
        {propia && (
          <div className="perfil-hoja-album__acciones">
            {libres > 0 && (
              <Boton variante="primario" onClick={() => setSubiendo(true)}>
                {T.agregarFotos}
              </Boton>
            )}
            <Boton onClick={() => setEditandoAlbum(true)}>{T.editar}</Boton>
            {fotos.length > 0 && <Boton onClick={() => onOrganizar?.(album.id)}>{T.organizar}</Boton>}
            <Boton variante="peligro" onClick={() => setEliminandoAlbum(true)}>
              {T.eliminar}
            </Boton>
          </div>
        )}
        {cuerpo}
      </div>
    </HojaDialogo>
    )}

      {visor !== null && fotos[visor] && (
        <VisorFotos
          fotos={fotos}
          indice={visor}
          onCambiar={setVisor}
          onCerrar={() => { setVisor(null); if (modo === 'visor') onCerrar() }}
          titulo={titulo}
          autor={duenio ? { ...duenio, propio: propia } : null}
          duenioId={usuarioId}
          comentarioInicial={comentarioInicial}
          propia={propia}
          onLeyenda={cambiarLeyenda}
          onEditarFoto={editarFoto}
          onMover={propia ? (f) => setMoviendo(f) : undefined}
          onEliminar={eliminarFoto}
        />
      )}
      {moviendo && (
        <HojaMoverFoto
          foto={moviendo}
          albumes={albumes}
          albumActualId={album.id}
          maximoPorAlbum={maximoPorAlbum}
          onMovida={async () => {
            avisar({ tipo: 'exito', texto: fototecaTextos.moverFoto.movida })
            setVisor((i) => (fotos.length <= 1 ? null : Math.min(i ?? 0, fotos.length - 2)))
            await refrescar()
          }}
          onCerrar={() => setMoviendo(null)}
        />
      )}
      {edicion && (
        <EditorFoto
          key={edicion.foto.id}
          fuente={FototecaService.urlFoto(edicion.foto)}
          nombre={`foto-${edicion.foto.id}`}
          leyendaInicial={edicion.foto.leyenda ?? ''}
          titulo={TE.titulo}
          accion={TE.guardar}
          onConfirmar={guardarEdicion}
          onCerrar={cerrarEditor}
        />
      )}
      {subiendo && (
        <SubirFotos
          album={{ ...resumen, cantidad: fotos.length }}
          cantidadTotal={cantidadTotal}
          maximo={maximo}
          maximoPorAlbum={maximoPorAlbum}
          onSubidas={refrescar}
          onCerrar={() => { setSubiendo(false); if (accion) onCerrar() }}
        />
      )}
      {editandoAlbum && <EditarAlbum album={resumen} onGuardado={refrescar} onCerrar={() => { setEditandoAlbum(false); if (accion) onCerrar() }} />}
      {eliminandoAlbum && (
        <EliminarAlbum
          album={{ ...resumen, cantidad: fotos.length }}
          albumes={albumes}
          maximoPorAlbum={maximoPorAlbum}
          onEliminado={async () => {
            avisar({ tipo: 'exito', texto: fototecaTextos.eliminarAlbum.eliminado })
            await onCambio?.()
            onCerrar()
          }}
          onCerrar={() => { setEliminandoAlbum(false); if (accion) onCerrar() }}
        />
      )}
    </>
  )
}

export default HojaAlbum
