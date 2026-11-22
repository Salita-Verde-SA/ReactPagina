import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { chatBorrado } from '../../utils/textos'
import BotonCircular from '../ui/BotonCircular'

const ITEMS = 'button[role="menuitem"]'

/**
 * Menú de acciones de un mensaje: botón "Más opciones" (visible al pasar el puntero o al enfocar, siempre
 * alcanzable con Tab) y un menú de vidrio con "Eliminar para todos" (solo si `puedeParaTodos`) y "Eliminar para mí".
 * Es controlado (`abierto`) para que la pulsación larga de la burbuja también pueda abrirlo. Va en un portal
 * anclado a `anclaRef` (la burbuja): el hilo tiene `overflow` y recortaría un menú interno. Escape lo cierra
 * devolviendo el foco al botón y marca el evento como atendido (`preventDefault`) para no cerrar la conversación.
 */
function MenuMensaje({ abierto, onCambiarAbierto, anclaRef, propio, puedeParaTodos, onElegir }) {
  const boton = useRef(null)
  const menu = useRef(null)
  const [posicion, setPosicion] = useState(null)
  const textos = chatBorrado

  useLayoutEffect(() => {
    if (!abierto) return undefined
    const medir = () => {
      const r = anclaRef?.current?.getBoundingClientRect()
      if (!r) return
      const alto = menu.current?.offsetHeight ?? 0
      const abajo = r.bottom + 6
      const top = abajo + alto > window.innerHeight && r.top - 6 - alto > 0 ? r.top - 6 - alto : abajo
      setPosicion(propio ? { top, right: Math.max(8, window.innerWidth - r.right) } : { top, left: Math.max(8, r.left) })
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [abierto, anclaRef, propio])

  useEffect(() => {
    if (!abierto) return undefined
    menu.current?.querySelector(ITEMS)?.focus()
    const afuera = (e) => {
      if (menu.current?.contains(e.target) || boton.current?.contains(e.target)) return
      onCambiarAbierto(false)
    }
    document.addEventListener('pointerdown', afuera)
    return () => document.removeEventListener('pointerdown', afuera)
  }, [abierto, onCambiarAbierto])

  const cerrarConFoco = () => {
    onCambiarAbierto(false)
    boton.current?.focus()
  }

  const alTeclear = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      cerrarConFoco()
      return
    }
    if (e.key === 'Tab') {
      onCambiarAbierto(false)
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = [...menu.current.querySelectorAll(ITEMS)]
    const actual = items.indexOf(document.activeElement)
    const paso = e.key === 'ArrowDown' ? 1 : -1
    items[(actual + paso + items.length) % items.length]?.focus()
  }

  const elegir = (alcance) => {
    cerrarConFoco()
    onElegir(alcance)
  }

  return (
    <>
      <BotonCircular
        ref={boton}
        etiqueta={textos.masOpciones}
        icono="mas-opciones"
        tamanio="sm"
        className="chat-menu__boton"
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => onCambiarAbierto(!abierto)}
      />
      {abierto &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            aria-label={textos.menu}
            className="chat-menu ui-vidrio-menu"
            style={posicion ?? undefined}
            onKeyDown={alTeclear}
          >
            {puedeParaTodos && (
              <button type="button" role="menuitem" className="chat-menu__item" onClick={() => elegir('todos')}>
                {textos.paraTodos}
              </button>
            )}
            <button type="button" role="menuitem" className="chat-menu__item" onClick={() => elegir('mi')}>
              {textos.paraMi}
            </button>
          </div>,
          document.body
        )}
    </>
  )
}

export default MenuMensaje
