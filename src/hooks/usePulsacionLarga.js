import { useCallback, useEffect, useRef } from 'react'

export const PULSACION_MS = 500
export const PULSACION_TOLERANCIA_PX = 10

/**
 * Pulsación larga táctil: devuelve manejadores de puntero para esparcir en un elemento. Dispara `alDisparar` tras
 * 500 ms con el dedo quieto; mover más de 10 px, soltar o cancelar el puntero (scroll) la cancela. Solo toque y
 * lápiz (el mouse usa el botón "Más opciones"). Mientras se presiona bloquea el menú contextual nativo, solo ahí.
 */
export function usePulsacionLarga(alDisparar) {
  const temporizador = useRef(null)
  const origen = useRef(null)
  const alDispararRef = useRef(alDisparar)
  alDispararRef.current = alDisparar

  const cancelar = useCallback(() => {
    clearTimeout(temporizador.current)
    temporizador.current = null
    origen.current = null
  }, [])

  useEffect(() => cancelar, [cancelar])

  const onPointerDown = useCallback(
    (e) => {
      if (e.pointerType === 'mouse') return
      cancelar()
      origen.current = { x: e.clientX, y: e.clientY }
      temporizador.current = setTimeout(() => {
        temporizador.current = null
        alDispararRef.current?.()
      }, PULSACION_MS)
    },
    [cancelar]
  )

  const onPointerMove = useCallback(
    (e) => {
      if (!origen.current) return
      const distancia = Math.hypot(e.clientX - origen.current.x, e.clientY - origen.current.y)
      if (distancia > PULSACION_TOLERANCIA_PX) cancelar()
    },
    [cancelar]
  )

  const onContextMenu = useCallback((e) => {
    if (origen.current) e.preventDefault()
  }, [])

  return { onPointerDown, onPointerMove, onPointerUp: cancelar, onPointerCancel: cancelar, onContextMenu }
}
