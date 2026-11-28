import { useEffect, useRef, useState } from 'react'
import { useFototeca } from '../../hooks/useFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import EstadoVacio from '../ui/EstadoVacio'
import Icono from '../ui/Icono'
import SeccionCabecera from '../ui/SeccionCabecera'
import { FototecaService } from '../../services/fototecaService'
import { agruparEnAlbumes } from '../../utils/albumesFototeca'
import AlbumFototeca from './AlbumFototeca'
import OrganizarFototeca from './OrganizarFototeca'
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
 * Tocar una miniatura abre el visor.
 */
function SeccionFototeca({ titulo, onGuardar, propia = false, usuarioId, fotosIniciales, titulosAlbumes, hayMas = false, duenio = null }) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [volverFoco, setVolverFoco] = useState(false)
  const [visor, setVisor] = useState(null) // { album, foto }
  const [subiendo, setSubiendo] = useState(false)
  const [organizando, setOrganizando] = useState(false)
  const lapiz = useRef(null)

  const datos = useFototeca(usuarioId, {
    propia,
    activo: Boolean(usuarioId) && (propia || hayMas),
    iniciales: propia ? undefined : fotosIniciales,
  })
  const fotos = datos.estado === 'ok' ? datos.fotos : []
  const albumes = agruparEnAlbumes(fotos, propia ? datos.titulosAlbumes : titulosAlbumes)
  const titularAlbum = async (indice, texto) => {
    await FototecaService.titularAlbum(indice, texto)
    await datos.recargar()
  }
  const cambiarLeyenda = async (fotoId, texto) => {
    await FototecaService.cambiarLeyenda(fotoId, texto)
    await datos.recargar()
  }
  const fotosDelVisor = visor ? (albumes[visor.album]?.fotos ?? []) : []
  const libres = Math.max(0, (datos.maximo ?? MAXIMO) - (propia ? datos.cantidad : fotos.length))

  useEffect(() => {
    if (!editando && volverFoco) {
      lapiz.current?.focus()
      setVolverFoco(false)
    }
  }, [editando, volverFoco])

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
            <button type="button" className="perfil-fototeca__organizar" onClick={() => setOrganizando(true)}>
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
      {cuerpo}
      {visor !== null && fotosDelVisor[visor.foto] && (
        <VisorFotos
          fotos={fotosDelVisor}
          indice={visor.foto}
          onCambiar={(foto) => setVisor({ ...visor, foto })}
          onCerrar={() => setVisor(null)}
          titulo={albumes[visor.album]?.titulo ?? null}
          autor={duenio ? { ...duenio, propio: propia } : null}
          propia={propia}
          onLeyenda={cambiarLeyenda}
        />
      )}
      {subiendo && <SubirFotos lugares={libres} onSubidas={datos.recargar} onCerrar={() => setSubiendo(false)} />}
      {organizando && <OrganizarFototeca fotos={fotos} onCambio={datos.recargar} onCerrar={() => setOrganizando(false)} />}
    </section>
  )
}

export default SeccionFototeca
