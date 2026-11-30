import { useEffect, useState } from 'react'

const CONSULTA = '(pointer: coarse), (hover: none)'

/** `true` en dispositivos táctiles (puntero grueso o sin hover); se actualiza en vivo. Sin `matchMedia` es `false`. */
export function useEntradaTactil() {
  const [tactil, setTactil] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(CONSULTA).matches)
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia(CONSULTA)
    setTactil(mq.matches)
    const alCambiar = (e) => setTactil(e.matches)
    mq.addEventListener('change', alCambiar)
    return () => mq.removeEventListener('change', alCambiar)
  }, [])
  return tactil
}
