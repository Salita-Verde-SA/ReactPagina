import { useEffect, useRef } from 'react'

const FOCALIZABLES =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Diálogos abiertos, el último arriba: solo ese atiende Escape y Tab (los de abajo se callan). */
const pila = []

/**
 * Comportamiento accesible de un diálogo modal: foco inicial dentro, foco atrapado con Tab,
 * Escape para cerrar y foco devuelto al elemento previo al cerrar.
 * Devuelve el `ref` que va en el contenedor `role="dialog"`.
 * `focoInicial: 'contenedor'` enfoca el propio diálogo (tabindex -1) en vez del primer control: así un botón como
 * "Cerrar" no muestra el anillo de foco al abrir con el ratón o el dedo; con teclado el primer Tab llega al control.
 */
export function useDialogo(abierto, alCerrar, { focoInicial = 'primero' } = {}) {
  const dialogoRef = useRef(null)
  const alCerrarRef = useRef(alCerrar)
  alCerrarRef.current = alCerrar

  useEffect(() => {
    if (!abierto) return undefined
    const previo = document.activeElement
    const dialogo = dialogoRef.current
    if (focoInicial === 'contenedor' && dialogo) {
      if (!dialogo.hasAttribute('tabindex')) dialogo.setAttribute('tabindex', '-1')
      dialogo.focus({ preventScroll: true })
    } else {
      dialogo?.querySelector(FOCALIZABLES)?.focus()
    }

    const id = Symbol('dialogo')
    pila.push(id)
    const alTeclear = (e) => {
      if (pila[pila.length - 1] !== id) return
      if (e.key === 'Escape') {
        e.stopPropagation()
        alCerrarRef.current?.()
        return
      }
      if (e.key !== 'Tab' || !dialogo) return
      const elementos = [...dialogo.querySelectorAll(FOCALIZABLES)]
      if (elementos.length === 0) return
      const primero = elementos[0]
      const ultimo = elementos[elementos.length - 1]
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === dialogo)) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero.focus()
      }
    }
    document.addEventListener('keydown', alTeclear)
    return () => {
      document.removeEventListener('keydown', alTeclear)
      const posicion = pila.indexOf(id)
      if (posicion >= 0) pila.splice(posicion, 1)
      if (previo && typeof previo.focus === 'function') previo.focus()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto])

  return dialogoRef
}
