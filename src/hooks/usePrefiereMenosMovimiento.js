import { useEffect, useState } from 'react'

const CONSULTA = '(prefers-reduced-motion: reduce)'

/** `true` si el sistema pide menos movimiento; escucha los cambios en vivo. */
export function usePrefiereMenosMovimiento() {
  const [reducido, setReducido] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(CONSULTA).matches)
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia(CONSULTA)
    setReducido(mq.matches)
    const alCambiar = (e) => setReducido(e.matches)
    mq.addEventListener('change', alCambiar)
    return () => mq.removeEventListener('change', alCambiar)
  }, [])
  return reducido
}
