import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { personalizacionTextos } from '../../utils/textos'
import BotonCircular from '../ui/BotonCircular'
import '../../css/ui/personalizacion.css'

const ITEMS = 'button[role="menuitem"]'
const ALTO_ESTIMADO = 100
const ANCHO_ESTIMADO = 220
const MARGEN = 8

/**
 * Menú de una tarjeta de evento: botón "Más opciones" y un menú de vidrio (capa flotante) con "No me interesa" y,
 * si la tarjeta es una recomendación, "¿Por qué veo esto?". Va en un portal anclado al botón para que ningún carrusel
 * con `overflow` lo recorte. Flechas mueven el foco, Escape cierra devolviendo el foco al botón.
 */
function MenuTarjeta({ conPorQue = false, onNoMeInteresa, onPorQue, className = '' }) {
  const textos = personalizacionTextos
  const boton = useRef(null)
  const menu = useRef(null)
  const [abierto, setAbierto] = useState(false)
  const [posicion, setPosicion] = useState(null)

  useLayoutEffect(() => {
    if (!abierto) return undefined
    const medir = () => {
      const r = boton.current?.getBoundingClientRect()
      if (!r) return
      const alto = menu.current?.offsetHeight || ALTO_ESTIMADO
      const abajo = r.bottom + 6
      const top = abajo + alto > window.innerHeight && r.top - 6 - alto > 0 ? r.top - 6 - alto : abajo
      const ancho = menu.current?.offsetWidth || ANCHO_ESTIMADO
      // Alineado al borde derecho del botón y siempre entero dentro de la pantalla
      const left = Math.min(Math.max(MARGEN, r.right - ancho), window.innerWidth - ancho - MARGEN)
      setPosicion({ top, left })
    }
    medir()
    window.addEventListener('resize', medir)
    window.addEventListener('scroll', medir, true)
    return () => {
      window.removeEventListener('resize', medir)
      window.removeEventListener('scroll', medir, true)
    }
  }, [abierto])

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
      cerrarConFoco()
      return
    }
    if (e.key === 'Tab') {
      setAbierto(false)
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = [...menu.current.querySelectorAll(ITEMS)]
    const actual = items.indexOf(document.activeElement)
    const paso = e.key === 'ArrowDown' ? 1 : -1
    items[(actual + paso + items.length) % items.length]?.focus()
  }

  const elegir = (accion) => {
    setAbierto(false)
    accion?.()
  }

  return (
    <>
      <BotonCircular
        ref={boton}
        etiqueta={textos.masOpciones}
        icono="mas-opciones"
        tamanio="sm"
        className={`ui-menu-tarjeta__boton ${className}`.trim()}
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((a) => !a)}
      />
      {abierto &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            aria-label={textos.menu}
            className="ui-menu-tarjeta ui-vidrio-menu"
            style={posicion ?? undefined}
            onKeyDown={alTeclear}
          >
            <button type="button" role="menuitem" className="ui-menu-tarjeta__item" onClick={() => elegir(onNoMeInteresa)}>
              {textos.noMeInteresa}
            </button>
            {conPorQue && (
              <button type="button" role="menuitem" className="ui-menu-tarjeta__item" onClick={() => elegir(onPorQue)}>
                {textos.porQueVeoEsto}
              </button>
            )}
          </div>,
          document.body
        )}
    </>
  )
}

export default MenuTarjeta
