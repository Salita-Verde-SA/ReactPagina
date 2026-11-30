import { useEffect, useState } from 'react'

const CONSULTA = '(min-width: 1024px)'

/** `true` desde 1024 px de ancho (escritorio del editor de fotos); se actualiza en vivo. Sin `matchMedia` es `false`. */
export function useEscritorio() {
  const [escritorio, setEscritorio] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(CONSULTA).matches)
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia(CONSULTA)
    setEscritorio(mq.matches)
    const alCambiar = (e) => setEscritorio(e.matches)
    mq.addEventListener('change', alCambiar)
    return () => mq.removeEventListener('change', alCambiar)
  }, [])
  return escritorio
}
