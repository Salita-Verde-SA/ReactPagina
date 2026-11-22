import { useCallback, useEffect, useRef } from 'react'

const MARCA = 'buscadorAbierto'
const hayMarcador = () => Boolean(window.history.state?.[MARCA])

/**
 * Hace que el "atrás" del navegador cierre un desplegable (p. ej. el buscador móvil) en lugar de salir de la página.
 * Al abrirse agrega una entrada de historial marcada (conserva el state de React Router); `popstate` llama a `alCerrar`.
 * Si se cierra por otra vía y el marcador sigue siendo la entrada actual, lo retira con `history.back()`.
 * Devuelve `marcadorActivo()`: si es true, conviene navegar con `replace` para que el destino reemplace el marcador.
 */
export function useCierreConAtras(abierto, alCerrar) {
  const empujado = useRef(false)
  const cerrarRef = useRef(alCerrar)
  useEffect(() => {
    cerrarRef.current = alCerrar
  })

  useEffect(() => {
    if (!abierto) return undefined
    window.history.pushState({ ...window.history.state, [MARCA]: true }, '')
    empujado.current = true
    const alRetroceder = () => {
      empujado.current = false
      cerrarRef.current?.()
    }
    window.addEventListener('popstate', alRetroceder)
    return () => {
      window.removeEventListener('popstate', alRetroceder)
      if (empujado.current && hayMarcador()) window.history.back()
      empujado.current = false
    }
  }, [abierto])

  return useCallback(() => empujado.current && hayMarcador(), [])
}
