import { useEffect, useRef, useState } from 'react'
import { BorradoresService } from '../../services/borradoresService'
import { fototecaTextos } from '../../utils/textos'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import '../../css/paginas/borradores.css'

const T = fototecaTextos.borradores
const ITEMS = 'button[role="menuitem"]'

/**
 * Entrada "Borradores (N)" del perfil propio: una acción más de la cabecera de la sección (mismo estilo que
 * "Organizar"), a la derecha del título. Sin borradores no se dibuja.
 */
export function EntradaBorradores({ cantidad, onClick }) {
  if (!cantidad) return null
  return (
    <button type="button" className="ui-seccion-cabecera__accion perfil-borradores__accion" onClick={onClick}>
      {T.entrada(cantidad)}
    </button>
  )
}

/**
 * Menú "•••" de un borrador: Continuar editando y Eliminar. Puntos blancos sin caja sobre la miniatura (área de 44 px);
 * Escape o un clic afuera lo cierran devolviendo el foco, las flechas recorren las opciones y frena sus eventos para no
 * cerrar la hoja.
 */
function MenuBorrador({ onContinuar, onEliminar }) {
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
    items[(actual + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
  }
  const elegir = (accion) => {
    cerrarConFoco()
    accion()
  }

  return (
    <div className="perfil-borradores__menu" onClick={(e) => e.stopPropagation()}>
      <button ref={boton} type="button" className="perfil-borradores__puntos" aria-label={T.menuBoton} aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
        <Icono nombre="mas-opciones" />
      </button>
      {abierto && (
        <div ref={menu} role="menu" aria-label={T.menu} className="perfil-borradores__lista ui-vidrio-menu" onKeyDown={alTeclear}>
          <button type="button" role="menuitem" className="perfil-borradores__item" onClick={() => elegir(onContinuar)}>
            <Icono nombre="editar" />
            {T.continuar}
          </button>
          <button type="button" role="menuitem" className="perfil-borradores__item perfil-borradores__item--peligro" onClick={() => elegir(onEliminar)}>
            <Icono nombre="papelera" />
            {T.eliminar}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Hoja con los borradores del perfil propio (grilla de miniaturas 4:5). Tocar uno lo abre en el editor; el menú "•••" de cada
 * uno ofrece Continuar editando y Eliminar (la confirmación la pide quien la usa). Nunca se monta en perfiles ajenos.
 */
function HojaBorradores({ borradores, onAbrir, onEliminar, onCerrar }) {
  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <div className="perfil-borradores">
        <p className="perfil-borradores__ayuda">{T.ayuda}</p>
        <ul className="perfil-borradores__grilla">
          {borradores.map((b, i) => (
            <li key={b.id} className="perfil-borradores__tile">
              <button type="button" className="perfil-borradores__abrir" aria-label={T.abrir(i + 1)} onClick={() => onAbrir(b)}>
                <img src={BorradoresService.urlMiniatura(b)} alt="" draggable="false" />
              </button>
              <MenuBorrador onContinuar={() => onAbrir(b)} onEliminar={() => onEliminar(b)} />
            </li>
          ))}
        </ul>
      </div>
    </HojaDialogo>
  )
}

export default HojaBorradores
