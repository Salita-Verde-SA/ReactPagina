import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useComentariosFoto } from '../../hooks/useComentariosFoto'
import { useResaltarComentario } from '../../hooks/useResaltarComentario'
import { tiempoRelativo } from '../../utils/tiempoRelativo'
import { fototecaInteraccionesTextos, textoDeError } from '../../utils/textos'
import { urlFotoUsuario } from '../../utils/usuarios'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import Avatar from '../ui/Avatar'
import BotonCircular from '../ui/BotonCircular'
import Esqueleto from '../ui/Esqueleto'
import CompositorComentario from './CompositorComentario'
import Icono from '../ui/Icono'
import NombreUsuario from '../ui/NombreUsuario'
import '../../css/paginas/panelComentarios.css'

const T = fototecaInteraccionesTextos.hoja
const TP = fototecaInteraccionesTextos.panel

/** "•••" de un comentario borrable: menú con "Eliminar". Escape lo cierra sin cerrar el panel. */
function MenuComentario({ nombre, onEliminar }) {
  const [abierto, setAbierto] = useState(false)
  const boton = useRef(null)
  const menu = useRef(null)

  useEffect(() => {
    if (!abierto) return undefined
    menu.current?.querySelector('button')?.focus()
    const afuera = (e) => {
      if (menu.current?.contains(e.target) || boton.current?.contains(e.target)) return
      setAbierto(false)
    }
    document.addEventListener('pointerdown', afuera)
    return () => document.removeEventListener('pointerdown', afuera)
  }, [abierto])

  const alTeclear = (e) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    setAbierto(false)
    boton.current?.focus()
  }

  return (
    <div className="perfil-panel__menu" onKeyDown={alTeclear}>
      <button
        ref={boton}
        type="button"
        className="perfil-panel__menu-boton"
        aria-label={TP.opcionesComentario(nombre)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
      >
        <Icono nombre="mas-opciones" />
      </button>
      {abierto && (
        <div ref={menu} role="menu" aria-label={TP.opcionesComentario(nombre)} className="perfil-panel__menu-lista ui-vidrio-menu">
          <button
            type="button"
            role="menuitem"
            className="perfil-panel__menu-item"
            onClick={() => {
              setAbierto(false)
              // El foco vuelve al "•••" cuando se cierre la confirmación (el ítem del menú ya no existe).
              boton.current?.focus()
              onEliminar()
            }}
          >
            <Icono nombre="papelera" />
            {T.eliminar}
          </button>
        </div>
      )}
    </div>
  )
}

function Fila({ usuario, destino, children, tiempo, creado, accion, comentarioId, resaltada = false }) {
  const nombre = usuario.username || usuario.nombre
  return (
    <li className={`perfil-panel__fila${resaltada ? ' perfil-panel__fila--resaltada' : ''}`} data-comentario-id={comentarioId}>
      <Link to={destino} className="perfil-panel__avatar" aria-label={usuario.nombre || nombre}>
        <Avatar src={usuario.foto ?? urlFotoUsuario(usuario)} nombre={usuario.nombre || nombre} tamanio="xs" />
      </Link>
      <div className="perfil-panel__cuerpo">
        <p className="perfil-panel__texto">
          <Link to={destino} className="perfil-panel__usuario">
            <strong>@{nombre}</strong>
          </Link>{' '}
          <span className="perfil-panel__mensaje">{children}</span>
        </p>
        {tiempo && (
          <time className="perfil-panel__tiempo" dateTime={creado}>
            {tiempo}
          </time>
        )}
      </div>
      {accion}
    </li>
  )
}

/**
 * Comentarios de la foto activa como columna integrada del visor (escritorio, >= 1024 px): vive al lado de la foto
 * activa, con su misma altura, en vidrio. Cabecera con quien subió la foto y cerrar; la descripción es el primer
 * elemento; lista desplazable (avatar, @usuario en negrita, texto, tiempo y "•••" para borrar si se puede); campo en
 * forma de píldora fijo abajo con "Publicar" (verde cuando hay texto). Al abrir el foco va al campo; el visor lo
 * cierra con Escape y devuelve el foco a "Comentarios". `abierta` solo marca el sentido de la animación (el visor la
 * desmonta cuando termina). `onCambio(+1|-1)` mantiene el conteo del visor. Con `resaltar` (id de un comentario, del
 * enlace de una notificación) lo lleva a la vista y le da un brillo de 1,5 s (ver `useResaltarComentario`).
 */
function PanelComentariosFoto({ duenioId, fotoId, esDuenio = false, autor, leyenda, abierta = true, resaltar = null, onCerrar, onNoDisponible, onCambio }) {
  const confirmar = useConfirmar()
  const { avisar } = useToast()
  const { items, hayAnteriores, cerrados, cargando, cargandoMas, error, noDisponible, verAnteriores, publicar, borrar, reintentar } =
    useComentariosFoto(duenioId, fotoId)
  const lista = useRef(null)
  const campo = useRef(null)
  const alNoDisponible = useRef(onNoDisponible)
  alNoDisponible.current = onNoDisponible

  useEffect(() => {
    if (noDisponible) alNoDisponible.current?.()
  }, [noDisponible])

  const compositor = !cerrados && !cargando && !error && !noDisponible
  // Al aparecer el campo, el foco va ahí (una vez por foto).
  const enfocadoEn = useRef(null)
  useEffect(() => {
    if (compositor && enfocadoEn.current !== fotoId) {
      enfocadoEn.current = fotoId
      campo.current?.focus()
    }
  }, [compositor, fotoId])

  // Al cargar y al publicar se baja al último; "Ver anteriores" antepone y no mueve el último.
  const ultimo = items.at(-1)?.id
  useEffect(() => {
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight
  }, [ultimo])

  const resaltado = useResaltarComentario({
    id: resaltar,
    items,
    hayAnteriores,
    cargando,
    cargandoMas,
    verAnteriores,
    alEncontrar: (id) => lista.current?.querySelector(`[data-comentario-id="${id}"]`)?.scrollIntoView?.({ block: 'center' }),
  })

  const eliminar = async (comentario) => {
    const acepto = await confirmar({ titulo: T.confirmarTitulo, mensaje: T.confirmarMensaje, textoConfirmar: T.eliminar, destructivo: true })
    if (!acepto) return
    const ok = await borrar(comentario.id)
    if (ok) onCambio?.(-1)
    else avisar({ tipo: 'error', texto: T.errorEliminar })
  }

  const destinoAutor = autor?.propio || !autor?.username ? '/perfil' : `/perfil/${autor.username}`

  let estado = null
  if (cargando) {
    estado = <Esqueleto variante="fila" lineas={3} etiqueta="Cargando comentarios…" />
  } else if (error) {
    estado = (
      <Alerta variante="error" accion={{ texto: T.reintentar, onClick: reintentar }}>
        {textoDeError(error, T.errorCargar)}
      </Alerta>
    )
  } else if (cerrados && !esDuenio) {
    estado = <p className="perfil-panel__aviso">{T.cerrados}</p>
  } else if (items.length === 0) {
    estado = <p className="perfil-panel__aviso">{T.vacio}</p>
  }
  const verLista = !cargando && !error && !(cerrados && !esDuenio)

  return (
    <aside className="perfil-panel" aria-label={T.titulo} data-abierta={abierta ? 'true' : 'false'}>
      <header className="perfil-panel__cabecera">
        {autor && (
          <Link to={destinoAutor} className="perfil-panel__autor">
            <Avatar src={autor.foto} nombre={autor.nombre} tamanio="xs" />
            <NombreUsuario verificado={autor.verificado === true}>@{autor.username || autor.nombre}</NombreUsuario>
          </Link>
        )}
        <BotonCircular etiqueta={`Cerrar ${T.titulo.toLowerCase()}`} icono="cerrar" tamanio="sm" className="ui-circular--plano perfil-panel__cerrar" onClick={onCerrar} />
      </header>
      <div className="perfil-panel__lista" ref={lista}>
        {verLista && hayAnteriores && (
          <button type="button" className="perfil-panel__anteriores" onClick={verAnteriores} disabled={cargandoMas} aria-busy={cargandoMas}>
            {T.verAnteriores}
          </button>
        )}
        <ul className="perfil-panel__items">
          {leyenda && autor && (
            <Fila usuario={{ username: autor.username, nombre: autor.nombre, foto: autor.foto }} destino={destinoAutor}>
              {leyenda}
            </Fila>
          )}
          {verLista &&
            items.map((c) => (
              <Fila
                key={c.id}
                comentarioId={c.id}
                resaltada={resaltado === c.id}
                usuario={c.autor}
                destino={c.propio || !c.autor.username ? '/perfil' : `/perfil/${c.autor.username}`}
                tiempo={tiempoRelativo(c.creado)}
                creado={c.creado}
                accion={c.puedeBorrar ? <MenuComentario nombre={c.autor.nombre || c.autor.username} onEliminar={() => eliminar(c)} /> : null}
              >
                {c.texto}
              </Fila>
            ))}
        </ul>
        {estado}
        {cerrados && esDuenio && !cargando && !error ? <p className="perfil-panel__aviso">{T.cerradosDueno}</p> : null}
      </div>
      {compositor && (
        <CompositorComentario
          campoRef={campo}
          onPublicar={async (texto) => {
            await publicar(texto)
            onCambio?.(1)
          }}
        />
      )}
    </aside>
  )
}

export default PanelComentariosFoto
