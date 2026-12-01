import { useEffect, useRef, useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { ESTADOS_AVISO, fechaCorta, tituloAlbum } from '../../utils/albumesFototeca'
import { fototecaTextos } from '../../utils/textos'
import Icono from '../ui/Icono'
import '../../css/paginas/perfil.css'

const T = fototecaTextos.album
/** Tarjetas que se dibujan por pila: la portada y las que asoman detrás. */
const MAX_TARJETAS = 3

/**
 * Álbum de la Fototeca: una pila estática de tarjetas con la portada al frente y hasta dos fotos asomando detrás
 * (`primeras`, con la portada elegida primero), y un chip de vidrio sobre la portada con el título (el del álbum o
 * el de su salida) y la fecha corta. Un clic, un toque o Enter llaman a `onAbrir(album)` (el padre abre el álbum).
 * La dueña ve un aviso bajo la pila cuando el álbum no lo ve nadie más (`estado` distinto de `VISIBLE`: asistencia
 * oculta o ya no marcada); las demás personas nunca reciben `estado`. Un álbum sin fotos muestra una tarjeta vacía.
 */
const ACCIONES = ['subir', 'editar', 'organizar', 'ver', 'eliminar']

/** "•••" de la dueña sobre el álbum: los ajustes viven acá (tocar el álbum abre sus fotos). */
function MenuAlbum({ nombre, onAccion }) {
  const [abierto, setAbierto] = useState(false)
  const boton = useRef(null)
  const menu = useRef(null)
  useEffect(() => {
    if (!abierto) return undefined
    menu.current?.querySelector('[role="menuitem"]')?.focus()
    const afuera = (e) => {
      if (menu.current?.contains(e.target) || boton.current?.contains(e.target)) return
      setAbierto(false)
    }
    document.addEventListener('pointerdown', afuera)
    return () => document.removeEventListener('pointerdown', afuera)
  }, [abierto])
  const alTeclear = (e) => {
    const items = [...(menu.current?.querySelectorAll('[role="menuitem"]') ?? [])]
    const i = items.indexOf(document.activeElement)
    if (e.key === 'Escape') { e.preventDefault(); setAbierto(false); boton.current?.focus() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length]?.focus() }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus() }
  }
  return (
    <div className="perfil-album__menu">
      <button
        ref={boton}
        type="button"
        className="perfil-album__opciones"
        aria-label={T.opciones(nombre)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
      >
        <Icono nombre="mas-opciones" />
      </button>
      {abierto && (
        <div ref={menu} role="menu" className="perfil-album__menu-lista ui-vidrio-menu" onKeyDown={alTeclear}>
          {ACCIONES.map((accion) => (
            <button
              key={accion}
              type="button"
              role="menuitem"
              className={`perfil-album__menu-item${accion === 'eliminar' ? ' perfil-album__menu-item--peligro' : ''}`}
              onClick={() => { setAbierto(false); onAccion(accion) }}
            >
              {T.menu[accion]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function AlbumFototeca({ album, propia = false, onAbrir, onAccion }) {
  const nombre = tituloAlbum(album)
  const fecha = fechaCorta(album.fecha)
  const portada = album.portada ? [album.portada] : []
  const resto = (album.primeras ?? []).filter((f) => f.id !== album.portada?.id)
  const tarjetas = [...portada, ...resto].slice(0, MAX_TARJETAS)
  const aviso = propia ? T.avisos[ESTADOS_AVISO[album.estado]] : null

  return (
    <div className="perfil-album">
      <button
        type="button"
        className="perfil-album__pila"
        aria-label={T.abrir(nombre, album.cantidad ?? 0)}
        onClick={() => onAbrir(album)}
      >
        {tarjetas.length === 0 ? (
          <span className="perfil-album__tarjeta perfil-album__tarjeta--vacia" style={{ '--i': 0, '--n': 1 }}>
            <Icono nombre="imagen" />
          </span>
        ) : (
          tarjetas.map((foto, i) => (
            <span key={foto.id} className="perfil-album__tarjeta" style={{ '--i': i, '--n': tarjetas.length }}>
              <img src={FototecaService.urlFoto(foto)} alt={i === 0 ? foto.leyenda || '' : ''} loading="lazy" />
            </span>
          ))
        )}
        <span className="perfil-album__chip">
          <span className="perfil-album__chip-titulo">{nombre}</span>
          {fecha && <span className="perfil-album__chip-fecha">{fecha}</span>}
        </span>
        <svg className="perfil-album__trazo" viewBox="0 0 132 132" aria-hidden="true" focusable="false">
          <path pathLength="1" d="M66 131 H9 A8 8 0 0 1 1 123 V9 A8 8 0 0 1 9 1 H66" />
          <path pathLength="1" d="M66 131 H123 A8 8 0 0 0 131 123 V9 A8 8 0 0 0 123 1 H66" />
        </svg>
      </button>
      {propia && onAccion && <MenuAlbum nombre={nombre} onAccion={(accion) => onAccion(album, accion)} />}
      {aviso && (
        <p className="perfil-album__aviso" title={aviso}>
          <Icono nombre="candado" />
          <span>{T.avisoCorto}</span>
        </p>
      )}
    </div>
  )
}

export default AlbumFototeca
