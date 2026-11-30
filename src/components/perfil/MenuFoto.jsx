import { useEffect, useRef, useState } from 'react'
import { fototecaInteraccionesTextos, fototecaTextos } from '../../utils/textos'
import Icono from '../ui/Icono'

const T = fototecaTextos.menuFoto
const TI = fototecaInteraccionesTextos.menu
const ITEMS = 'button[role="menuitem"]'

/**
 * Menú "•••" de la foto activa del visor (solo la dueña lo monta): "Editar foto", "Editar descripción", "Les gustó"
 * y "Cerrar/Abrir comentarios" (estas dos solo si se pasan `onLesGusto` y `onAlternarComentarios`), "Mover a otro álbum" (si se pasa `onMover`) y "Eliminar". Va dentro de la tarjeta de la foto, arriba a la izquierda (el chip de quién la subió va a la derecha),
 * como un menú de vidrio. Escape o un clic afuera lo cierran devolviendo el foco al botón; las flechas recorren las
 * opciones. Frena los clics y las teclas para que no muevan el visor (zonas de toque, Escape del diálogo).
 */
function MenuFoto({ onEditarFoto, onEditarDescripcion, onMover, onEliminar, onLesGusto, onAlternarComentarios, comentariosCerrados = false }) {
  const [abierto, setAbierto] = useState(false)
  const boton = useRef(null)
  const menu = useRef(null)

  useEffect(() => {
    if (!abierto) return undefined
    menu.current?.querySelector(ITEMS)?.focus()
    const afuera = (e) => {
      if (menu.current?.contains(e.target) || boton.current?.contains(e.target)) return
      setAbierto(false)
    }
    document.addEventListener('pointerdown', afuera)
    return () => document.removeEventListener('pointerdown', afuera)
  }, [abierto])

  const cerrarConFoco = () => {
    setAbierto(false)
    boton.current?.focus()
  }

  const alTeclear = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      cerrarConFoco()
      return
    }
    if (e.key === 'Tab') {
      setAbierto(false)
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    e.stopPropagation()
    const items = [...menu.current.querySelectorAll(ITEMS)]
    const actual = items.indexOf(document.activeElement)
    const paso = e.key === 'ArrowDown' ? 1 : -1
    items[(actual + paso + items.length) % items.length]?.focus()
  }

  const elegir = (accion) => {
    cerrarConFoco()
    accion()
  }

  return (
    <div className="perfil-visor__menu" onClick={(e) => e.stopPropagation()}>
      <button
        ref={boton}
        type="button"
        className="perfil-visor__menu-boton"
        aria-label={T.boton}
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !abierto) {
            e.preventDefault()
            setAbierto(true)
          }
        }}
      >
        <Icono nombre="mas-opciones" />
      </button>
      {abierto && (
        <div ref={menu} role="menu" aria-label={T.menu} className="perfil-visor__menu-lista ui-vidrio-menu" onKeyDown={alTeclear}>
          <button type="button" role="menuitem" className="perfil-visor__menu-item" onClick={() => elegir(onEditarFoto)}>
            <Icono nombre="recortar" />
            {T.editarFoto}
          </button>
          <button type="button" role="menuitem" className="perfil-visor__menu-item" onClick={() => elegir(onEditarDescripcion)}>
            <Icono nombre="editar" />
            {T.editarDescripcion}
          </button>
          {onLesGusto && (
            <button type="button" role="menuitem" className="perfil-visor__menu-item" onClick={() => elegir(onLesGusto)}>
              <Icono nombre="corazon" />
              {TI.lesGusto}
            </button>
          )}
          {onAlternarComentarios && (
            <button type="button" role="menuitem" className="perfil-visor__menu-item" onClick={() => elegir(onAlternarComentarios)}>
              <Icono nombre={comentariosCerrados ? 'chat' : 'candado'} />
              {comentariosCerrados ? TI.abrirComentarios : TI.cerrarComentarios}
            </button>
          )}
          {onMover && (
            <button type="button" role="menuitem" className="perfil-visor__menu-item" onClick={() => elegir(onMover)}>
              <Icono nombre="imagen" />
              {fototecaTextos.moverFoto.boton}
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className="perfil-visor__menu-item perfil-visor__menu-item--peligro"
            onClick={() => elegir(onEliminar)}
          >
            <Icono nombre="papelera" />
            {T.eliminar}
          </button>
        </div>
      )}
    </div>
  )
}

export default MenuFoto
